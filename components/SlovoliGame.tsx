'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import SlovoliRules from '@/components/SlovoliRules';
import SpeakButton from '@/components/SpeakButton';
import StressedTitle from '@/components/StressedTitle';
import WordSaver from '@/components/WordSaver';
import {
  dailyWord,
  dayKey,
  isDictionaryWord,
  isLetter,
  isLost,
  isSolved,
  KEY_ROWS,
  keyboardState,
  MAX_ROWS,
  randomWord,
  scoreGuess,
  shareText,
  winRate,
  type LetterState,
  type SlovoliWord,
} from '@/lib/slovoli';
import {
  currentStreak,
  emptyStats,
  loadCloudStats,
  mergeStats,
  readStats,
  recordResult,
  saveCloudStats,
  subscribeCloudStats,
  writeStats,
  type SlovoliStats,
} from '@/lib/slovoli-stats';

const ROUNDS_KEY = 'slovar-urala:slovoli:rounds:v1';

type Mode = 'daily' | 'free';

/** Незаконченные раунды «Слова дня»: их можно продолжить после перезагрузки. */
function readSavedRounds(): Record<string, string[]> {
  try {
    const raw = window.localStorage.getItem(ROUNDS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    const clean: Record<string, string[]> = {};
    for (const [day, guesses] of Object.entries(parsed)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(guesses)) continue;
      clean[day] = guesses
        .filter((item): item is string => typeof item === 'string' && /^[А-ЯЁ]{5,6}$/.test(item))
        .slice(0, MAX_ROWS);
    }
    return clean;
  } catch {
    return {};
  }
}

function writeSavedRounds(rounds: Record<string, string[]>): void {
  try {
    window.localStorage.setItem(ROUNDS_KEY, JSON.stringify(rounds));
  } catch {
    /* приватный режим — просто не запоминаем раунд */
  }
}

const STATE_CLASS: Record<LetterState, string> = {
  correct: 'is-correct',
  present: 'is-present',
  absent: 'is-absent',
};

export default function SlovoliGame() {
  const { user } = useAuth();
  const [pool, setPool] = useState<SlovoliWord[] | null>(null);
  const [mode, setMode] = useState<Mode>('daily');
  const [daily, setDaily] = useState<{ word: SlovoliWord; number: number } | null>(null);
  const [free, setFree] = useState<SlovoliWord | null>(null);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [notice, setNotice] = useState('');
  const [shakeTick, setShakeTick] = useState(0);
  const [resultOpen, setResultOpen] = useState(false);
  const [stats, setStats] = useState<SlovoliStats | null>(null);
  const [shared, setShared] = useState('');

  const statsRef = useRef<SlovoliStats | null>(null);
  const recorded = useRef(new Set<string>());
  const freeRound = useRef(0);
  const mergedFor = useRef('');
  const restored = useRef(new Set<string>());

  /* ------------------------------ данные ------------------------------ */

  useEffect(() => {
    let alive = true;
    fetch('/data/slovoli.json')
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('нет файла'))))
      .then((data: SlovoliWord[]) => {
        if (alive) setPool(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (alive) setPool([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const local = readStats();
    statsRef.current = local;
    setStats(local);
  }, []);

  useEffect(() => {
    if (!pool?.length) return;
    const today = dayKey();
    const pick = dailyWord(pool, today);
    setDaily(pick);
    setGuesses(pick ? (readSavedRounds()[today] ?? []) : []);
    setInput('');
  }, [pool]);

  const answer = mode === 'daily' ? (daily?.word ?? null) : free;
  const length = answer?.letters.length ?? 5;
  const won = Boolean(answer) && isSolved(guesses, answer!.word);
  const lost = Boolean(answer) && isLost(guesses, answer!.word);
  const finished = Boolean(answer) && (won || lost);
  const keyboard = useMemo(
    () => (answer ? keyboardState(guesses, answer.word) : {}),
    [guesses, answer],
  );

  /* ------------------------------ статистика ------------------------------ */

  const recordRound = useCallback(
    (roundGuesses: string[], roundWon: boolean, roundKey: string, roundMode: Mode) => {
      if (recorded.current.has(roundKey)) return;
      recorded.current.add(roundKey);
      const current = statsRef.current;
      if (!current) return;
      const next = recordResult(current, {
        mode: roundMode,
        won: roundWon,
        attempts: roundGuesses.length,
        day: dayKey(),
      });
      if (next === current) return;
      statsRef.current = next;
      setStats(next);
      writeStats(next);
      const uid = user?.uid;
      if (uid) void saveCloudStats(uid, next).catch(() => {});
    },
    [user?.uid],
  );

  /** Слияние с профилем при входе: игры и победы не считаются дважды. */
  useEffect(() => {
    const uid = user?.uid;
    if (!uid || mergedFor.current === uid) return;
    mergedFor.current = uid;
    let alive = true;
    loadCloudStats(uid)
      .then((cloud) => {
        if (!alive) return;
        const local = statsRef.current ?? readStats();
        const merged = mergeStats(local, cloud ?? emptyStats());
        statsRef.current = merged;
        setStats(merged);
        writeStats(merged);
        void saveCloudStats(uid, merged).catch(() => {});
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user?.uid]);

  useEffect(() => {
    const uid = user?.uid;
    if (!uid) return;
    return subscribeCloudStats(uid, (cloud) => {
      if (!cloud) return;
      const local = statsRef.current;
      if (!local) return;
      const merged = mergeStats(local, cloud);
      if (JSON.stringify(merged) === JSON.stringify(local)) return;
      statsRef.current = merged;
      setStats(merged);
      writeStats(merged);
    });
  }, [user?.uid]);

  /* ------------------------------- раунд ------------------------------- */

  const shake = (message: string) => {
    setNotice(message);
    setShakeTick((value) => value + 1);
  };

  const addLetter = useCallback(
    (letter: string) => {
      if (!answer || finished) return;
      setInput((current) => (current.length >= answer.letters.length ? current : current + letter));
    },
    [answer, finished],
  );

  const removeLetter = () => {
    if (finished) return;
    setInput((current) => [...current].slice(0, -1).join(''));
  };

  const submit = useCallback(() => {
    if (!answer || finished) return;
    if (input.length < answer.letters.length) {
      shake('Недостаточно букв');
      return;
    }
    if (!isDictionaryWord(pool ?? [], input)) {
      shake('Такого слова нет в словаре Урала');
      return;
    }
    if (guesses.includes(input)) {
      shake('Это слово уже было');
      return;
    }
    const next = [...guesses, input];
    setGuesses(next);
    setInput('');
    setNotice('');
    if (mode === 'daily') {
      const rounds = readSavedRounds();
      rounds[dayKey()] = next;
      writeSavedRounds(rounds);
    }
    const isWin = input === answer.word;
    if (isWin || next.length >= MAX_ROWS) {
      const roundKey = mode === 'daily' ? `daily:${dayKey()}` : `free:${freeRound.current}`;
      recordRound(next, isWin, roundKey, mode);
      setResultOpen(true);
    }
  }, [answer, finished, input, guesses, pool, mode, recordRound]);

  const startFree = useCallback(
    (avoid?: string) => {
      if (!pool?.length) return;
      freeRound.current += 1;
      setFree(randomWord(pool, avoid));
      setGuesses([]);
      setInput('');
      setNotice('');
      setShared('');
    },
    [pool],
  );

  const switchMode = (next: Mode) => {
    if (next === mode) return;
    setMode(next);
    setInput('');
    setNotice('');
    setShared('');
    if (next === 'free') startFree(answer?.word);
    else setGuesses(readSavedRounds()[dayKey()] ?? []);
  };

  /** Восстановленный законченный раунд: статистику учитываем один раз. */
  useEffect(() => {
    if (mode !== 'daily' || !daily || !finished) return;
    const key = `daily:${dayKey()}`;
    if (restored.current.has(key)) return;
    restored.current.add(key);
    recordRound(guesses, won, key, 'daily');
  }, [mode, daily, finished, guesses, won, recordRound]);

  /* ------------------------------ клавиатура ------------------------------ */

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (resultOpen || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (event.key === 'Enter') {
        event.preventDefault();
        submit();
        return;
      }
      if (event.key === 'Backspace') {
        event.preventDefault();
        removeLetter();
        return;
      }
      const letter = event.key.toUpperCase();
      if (isLetter(letter)) {
        event.preventDefault();
        addLetter(letter);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submit, addLetter, finished, resultOpen]);

  /* ------------------------------- поделиться ------------------------------- */

  const share = async () => {
    if (!answer) return;
    const text = shareText({
      guesses,
      answer: answer.word,
      number: mode === 'daily' ? daily?.number : undefined,
      mode,
    });
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ text, url: 'https://slovar-urala.ru/slovoli/' });
        setShared('Результат отправлен.');
        return;
      }
      await navigator.clipboard.writeText(text);
      setShared('Результат скопирован — вставьте его в чат или соцсеть.');
    } catch {
      setShared('Не удалось поделиться: скопируйте текст из поля ниже.');
    }
  };

  const sharePreview = answer
    ? shareText({
        guesses,
        answer: answer.word,
        number: mode === 'daily' ? daily?.number : undefined,
        mode,
      })
    : '';

  /* -------------------------------- вид -------------------------------- */

  if (!pool) {
    return <p className="slovoli-loading">Загружаем слова…</p>;
  }

  if (!pool.length || !answer) {
    return (
      <div className="slovoli-empty">
        <p>Слова для игры не нашлись.</p>
        <Link className="btn btn--accent" href="/poisk/">
          Поиск по словарю
        </Link>
      </div>
    );
  }

  const streak = currentStreak(stats?.days ?? {});
  const rate = winRate(stats?.games ?? 0, stats?.wins ?? 0);
  const maxDistribution = Math.max(1, ...(stats?.distribution ?? [1]));
  const playedToday = stats?.days[dayKey()] !== undefined;

  return (
    <div className="slovoli">
      <div className="slovoli__head">
        <div>
          <p className="slovoli__eyebrow">
            {mode === 'daily' ? `Слово дня #${daily?.number ?? 0}` : 'Свободная игра'}
          </p>
          <h2 className="slovoli__title">
            {answer.letters.length} букв · {answer.sectionTitle}
          </h2>
        </div>
        <div className="slovoli__modes" role="group" aria-label="Режим игры">
          <button
            type="button"
            className={`slovoli__mode${mode === 'daily' ? ' is-active' : ''}`}
            onClick={() => switchMode('daily')}
            aria-pressed={mode === 'daily'}
          >
            Слово дня
          </button>
          <button
            type="button"
            className={`slovoli__mode${mode === 'free' ? ' is-active' : ''}`}
            onClick={() => switchMode('free')}
            aria-pressed={mode === 'free'}
          >
            Свободная игра
          </button>
        </div>
      </div>

      <div className="slovoli__board-wrap">
        <div
          className="slovoli-board"
          role="grid"
          aria-label={`Сетка ${MAX_ROWS} на ${length}`}
          style={{ ['--slovoli-cols' as string]: length }}
        >
          {Array.from({ length: MAX_ROWS }, (_, rowIndex) => {
            const guess = guesses[rowIndex];
            const current = rowIndex === guesses.length && !finished;
            const letters = guess ? [...guess] : current ? [...input] : [];
            const states = guess && answer ? scoreGuess(guess, answer.word) : [];
            const isLast = rowIndex === guesses.length - 1;
            const shaking = current && shakeTick > 0;
            return (
              <div
                key={shaking ? `${rowIndex}:${shakeTick}` : `${rowIndex}`}
                className={`slovoli-row${isLast && guess ? ' is-revealed' : ''}${
                  shaking ? ' is-shaking' : ''
                }`}
                role="row"
              >
                {Array.from({ length }, (_, column) => {
                  const letter = letters[column] ?? '';
                  const state = states[column];
                  return (
                    <div
                      key={column}
                      role="gridcell"
                      className={`slovoli-tile${letter ? ' is-filled' : ''}${
                        state ? ` ${STATE_CLASS[state]}` : ''
                      }`}
                      style={
                        isLast && state ? { animationDelay: `${column * 45}ms` } : undefined
                      }
                    >
                      {letter}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        <p className="slovoli-notice" role="status">
          {notice
            ? notice
            : mode === 'daily' && finished
              ? 'Сегодняшнее слово уже сыграно.'
              : '\u00a0'}
        </p>

        <div className="slovoli-keys">
          {KEY_ROWS.map((row) => (
            <div className="slovoli-keys__row" key={row.join('')}>
              {row.map((letter) => {
                const state = keyboard[letter];
                return (
                  <button
                    key={letter}
                    type="button"
                    className={`slovoli-key${state ? ` ${STATE_CLASS[state]}` : ''}`}
                    onClick={() => addLetter(letter)}
                    aria-label={`Буква ${letter}`}
                    disabled={finished}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
          ))}
          <div className="slovoli-keys__row">
            <button
              type="button"
              className="slovoli-key slovoli-key--wide"
              onClick={submit}
              disabled={finished}
            >
              Проверить
            </button>
            <button
              type="button"
              className="slovoli-key slovoli-key--wide"
              onClick={removeLetter}
              aria-label="Удалить букву"
              disabled={finished}
            >
              ⌫
            </button>
          </div>
        </div>

        <div className="slovoli__actions">
          <SlovoliRules />
          {finished && (
            <button type="button" className="btn btn--accent" onClick={() => setResultOpen(true)}>
              Результат раунда
            </button>
          )}
          {mode === 'free' && finished && (
            <button type="button" className="btn btn--ghost" onClick={() => startFree(answer.word)}>
              Ещё слово
            </button>
          )}
        </div>
      </div>

      <section className="slovoli-stats" aria-label="Статистика игрока">
        <div className="slovoli-stats__grid">
          <div>
            <strong>{stats?.games ?? 0}</strong>
            <span>сыграно</span>
          </div>
          <div>
            <strong>{rate}%</strong>
            <span>побед</span>
          </div>
          <div>
            <strong>{streak}</strong>
            <span>серия дней</span>
          </div>
          <div>
            <strong>{stats?.bestStreak ?? 0}</strong>
            <span>лучшая серия</span>
          </div>
        </div>
        <div className="slovoli-stats__bars">
          {Array.from({ length: MAX_ROWS }, (_, index) => {
            const value = stats?.distribution[index] ?? 0;
            return (
              <div className="slovoli-bar" key={index}>
                <span className="slovoli-bar__num">{index + 1}</span>
                <span className="slovoli-bar__track">
                  <span
                    className="slovoli-bar__fill"
                    style={{ width: `${Math.round((value / maxDistribution) * 100)}%` }}
                  />
                </span>
                <span className="slovoli-bar__count">{value}</span>
              </div>
            );
          })}
        </div>
        <p className="slovoli-stats__note">
          {user
            ? 'Статистика сохраняется в вашем профиле — она доступна на других устройствах.'
            : 'Статистика хранится в этом браузере. Войдите, чтобы сохранить её в профиле.'}
          {playedToday && mode === 'daily' ? ' Сегодняшний раунд уже засчитан.' : ''}
        </p>
      </section>

      {resultOpen && (
        <div
          className="slovoli-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="slovoli-result-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setResultOpen(false);
          }}
        >
          <div className="slovoli-modal__panel">
            <button
              type="button"
              className="slovoli-modal__close"
              onClick={() => setResultOpen(false)}
              aria-label="Закрыть результат"
            >
              ×
            </button>
            <p className={`slovoli-result__status${won ? ' is-win' : ' is-lose'}`}>
              {won
                ? `Слово отгадано с ${guesses.length}-й попытки`
                : 'Попытки закончились — слово открыто'}
            </p>
            <h2 className="slovoli-modal__word" id="slovoli-result-title">
              <StressedTitle text={answer.stressed} />
            </h2>
            <p className="slovoli-modal__meta">
              {answer.sectionTitle}
              {mode === 'daily' && daily?.number ? ` · Слово дня #${daily.number}` : ''}
            </p>
            <p className="slovoli-modal__gloss">{answer.gloss}</p>

            <div className="slovoli-modal__actions">
              <SpeakButton text={answer.stressed} compact />
              <WordSaver slug={answer.slug} title={answer.stressed} section={answer.sectionTitle} />
            </div>

            <Link className="btn btn--accent slovoli-modal__link" href={`/${answer.slug}/`}>
              Читать полную статью в словаре →
            </Link>

            <div className="slovoli-modal__actions">
              <button type="button" className="btn btn--ghost" onClick={share}>
                Поделиться результатом
              </button>
              {mode === 'free' && (
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => {
                    setResultOpen(false);
                    startFree(answer.word);
                  }}
                >
                  Ещё слово
                </button>
              )}
            </div>

            {shared ? <p className="slovoli-modal__note">{shared}</p> : null}
            <pre className="slovoli-share">{sharePreview}</pre>
          </div>
        </div>
      )}
    </div>
  );
}
