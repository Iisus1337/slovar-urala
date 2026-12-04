'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import CardExports from '@/components/CardExports';
import SpeakButton from '@/components/SpeakButton';
import StressedTitle from '@/components/StressedTitle';
import WordExports from '@/components/WordExports';
import {
  createFolder,
  deleteDictionary,
  deleteFolder,
  gradeReview,
  renameFolder,
  resetReviews,
  saveWordNote,
  setDictionaryFolder,
  setDictionaryKnown,
  subscribeDictionary,
  subscribeFolders,
  subscribeMistakes,
  subscribeReviews,
  upsertDictionary,
  type DictionaryEntry,
  type Folder,
  type Mistake,
  type ReviewCard,
  type ReviewGrade,
} from '@/lib/learning';
import { readGuestWords, writeGuestWords } from '@/lib/local-state';
import { describeDataError } from '@/lib/userdata';
import type { WordRow } from '@/lib/wordExport';

export type TrainerCard = {
  slug: string;
  title: string;
  subtitle: string;
  section: string;
  sectionTitle: string;
  excerpt: string;
};

function shuffled(list: string[]): string[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function TrainerClient({ count }: { count: number }) {
  const [cards, setCards] = useState<TrainerCard[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [restored, setRestored] = useState(false);
  const [known, setKnown] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [storageOk, setStorageOk] = useState(true);
  const [section, setSection] = useState('');
  const [tab, setTab] = useState<'cards' | 'list'>('cards');
  const [queue, setQueue] = useState<string[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [asked, setAsked] = useState(false);
  const { user } = useAuth();
  const [dictionary, setDictionary] = useState<DictionaryEntry[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [reviews, setReviews] = useState<ReviewCard[]>([]);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [folder, setFolder] = useState('');
  const [cloudReady, setCloudReady] = useState(false);
  const [query, setQuery] = useState('');
  const [noteSlug, setNoteSlug] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteState, setNoteState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [noteError, setNoteError] = useState('');
  const [guestNotes, setGuestNotes] = useState<Record<string, string>>({});
  const [grading, setGrading] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch('/data/trainer.json')
      .then((response) =>
        response.ok ? response.json() : Promise.reject(new Error(String(response.status))),
      )
      .then((list: TrainerCard[]) => {
        if (alive) setCards(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const words = readGuestWords();
    setKnown(words.filter((word) => word.known).map((word) => word.slug));
    setSaved(words.map((word) => word.slug));
    const notes: Record<string, string> = {};
    for (const word of words) if (word.note) notes[word.slug] = word.note;
    setGuestNotes(notes);
    setRestored(true);
  }, []);

  // Вошедшему ученику словарь, папки и повторения приходят из облака.
  useEffect(() => {
    if (!user) {
      setDictionary([]);
      setFolders([]);
      setReviews([]);
      setMistakes([]);
      setCloudReady(true);
      return;
    }
    setCloudReady(false);
    const stopDictionary = subscribeDictionary(
      user.uid,
      (items) => {
        setDictionary(items);
        setKnown(items.filter((item) => item.known).map((item) => item.slug));
        setSaved(items.map((item) => item.slug));
        setCloudReady(true);
      },
      () => setCloudReady(true),
    );
    const stopFolders = subscribeFolders(user.uid, setFolders, () => {});
    const stopReviews = subscribeReviews(user.uid, setReviews, () => {});
    const stopMistakes = subscribeMistakes(user.uid, setMistakes, () => {});
    return () => {
      stopDictionary();
      stopFolders();
      stopReviews();
      stopMistakes();
    };
  }, [user]);

  const pool = useMemo(
    () => (cards ?? []).filter((card) => !section || card.section === section),
    [cards, section],
  );

  const startQueue = useCallback(
    (knownList: string[]) => {
      const knownSet = new Set(knownList);
      setQueue(
        shuffled(pool.filter((card) => !knownSet.has(card.slug)).map((card) => card.slug)),
      );
      setFlipped(false);
    },
    [pool],
  );

  useEffect(() => {
    if (!restored || !cards) return;
    startQueue(known);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restored, cards, section, startQueue]);

  const knownSet = useMemo(() => new Set(known), [known]);

  const bySlug = useMemo(
    () => new Map((cards ?? []).map((card) => [card.slug, card])),
    [cards],
  );

  const sectionList = useMemo(() => {
    const seen: string[] = [];
    for (const card of cards ?? []) if (!seen.includes(card.section)) seen.push(card.section);
    return seen;
  }, [cards]);

  const sectionTitles = useMemo(() => {
    const map = new Map<string, string>();
    for (const card of cards ?? []) map.set(card.section, card.sectionTitle);
    return map;
  }, [cards]);

  const current = queue.length ? (bySlug.get(queue[0]) ?? null) : null;

  const knownInPool = useMemo(
    () => pool.filter((card) => knownSet.has(card.slug)).length,
    [pool, knownSet],
  );

  const percent = pool.length ? Math.round((knownInPool / pool.length) * 100) : 0;

  const dictionaryMap = useMemo(
    () => new Map(dictionary.map((item) => [item.slug, item])),
    [dictionary],
  );

  const mine = useMemo(() => {
    const set = new Set([...saved, ...known]);
    return (cards ?? []).filter(
      (card) =>
        set.has(card.slug) && (!folder || dictionaryMap.get(card.slug)?.folderId === folder),
    );
  }, [cards, saved, known, folder, dictionaryMap]);

  const visibleMine = useMemo(() => {
    const fold = (value: string) =>
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
    const needle = fold(query.trim());
    return mine.filter(
      (card) =>
        (!section || card.section === section) &&
        (!needle || fold(card.title).includes(needle)),
    );
  }, [mine, section, query]);

  const exportRows = useMemo<WordRow[]>(
    () =>
      visibleMine.map((card) => ({
        title: card.title,
        sectionTitle: card.sectionTitle,
        note: (user ? dictionaryMap.get(card.slug)?.note : guestNotes[card.slug]) ?? '',
        known: knownSet.has(card.slug),
      })),
    [visibleMine, user, dictionaryMap, guestNotes, knownSet],
  );

  const exportTitle = folder
    ? folders.find((item) => item.id === folder)?.name ?? 'Словник'
    : section
      ? sectionTitles.get(section) ?? 'Словник'
      : 'Словник';

  const due = useMemo(
    () => reviews.filter((review) => review.dueAt <= Date.now()),
    [reviews],
  );

  const total = cards?.length ?? count;

  const persistWords = useCallback((nextKnown: string[], nextSaved: string[]) => {
    const now = Date.now();
    const current = new Map(readGuestWords().map((word) => [word.slug, word]));
    const words = [...new Set([...nextKnown, ...nextSaved])].map((slug) => ({
      slug,
      known: nextKnown.includes(slug),
      addedAt: current.get(slug)?.addedAt ?? now,
      note: current.get(slug)?.note,
    }));
    if (!writeGuestWords(words)) setStorageOk(false);
  }, []);

  const know = () => {
    if (!current) return;
    const nextKnown = knownSet.has(current.slug) ? known : [...known, current.slug];
    setKnown(nextKnown);
    persistWords(nextKnown, saved);
    setQueue((list) => list.slice(1));
    setFlipped(false);
  };

  const repeat = () => {
    if (!current) return;
    setQueue((list) => (list.length <= 1 ? list : [...list.slice(1), list[0]]));
    setFlipped(false);
  };

  /** Четыре оценки SRS: «Снова», «Трудно», «Нормально», «Легко». */
  const rate = (grade: ReviewGrade) => {
    if (!current || grading) return;
    const card = current;
    const nextKnown = grade === 'good' || grade === 'easy';
    setGrading(true);
    setKnown((list) => {
      const has = list.includes(card.slug);
      if (nextKnown) return has ? list : [...list, card.slug];
      return list.includes(card.slug) ? list.filter((slug) => slug !== card.slug) : list;
    });
    if (user) {
      void gradeReview(user.uid, card.slug, grade, card.title)
        .then(
          () => setGrading(false),
          () => setGrading(false),
        );
      if (nextKnown) {
        void upsertDictionary(user.uid, {
          slug: card.slug,
          title: card.title,
          section: card.section,
          known: true,
          folderId: dictionaryMap.get(card.slug)?.folderId,
        }).catch(() => {});
      } else if (dictionaryMap.has(card.slug)) {
        void setDictionaryKnown(user.uid, card.slug, false).catch(() => {});
      }
    } else {
      setGrading(false);
    }
    setQueue((list) => list.slice(1));
    setFlipped(false);
  };

  const availableMistakes = mistakes.filter((item) => bySlug.has(item.slug));

  const repeatMistakes = () => {
    if (!availableMistakes.length) return;
    setQueue(shuffled(availableMistakes.map((item) => item.slug)));
    setTab('cards');
    setFlipped(false);
  };

  const remove = (slug: string) => {
    const nextKnown = known.filter((item) => item !== slug);
    const nextSaved = saved.filter((item) => item !== slug);
    setKnown(nextKnown);
    setSaved(nextSaved);
    if (user) void deleteDictionary(user.uid, slug).catch(() => {});
    else persistWords(nextKnown, nextSaved);
  };

  const resetProgress = () => {
    if (!asked) {
      setAsked(true);
      return;
    }
    setAsked(false);
    setKnown([]);
    if (user) {
      void (async () => {
        for (const item of dictionary) {
          if (item.known) await setDictionaryKnown(user.uid, item.slug, false);
        }
        await resetReviews(user.uid);
      })().catch(() => {});
    } else {
      persistWords([], saved);
    }
    startQueue([]);
  };

  const startDue = () => {
    const dueSet = new Set(due.map((review) => review.slug));
    setQueue(pool.filter((card) => dueSet.has(card.slug)).map((card) => card.slug));
    setTab('cards');
    setFlipped(false);
  };

  const moveToFolder = async (slug: string, folderId: string) => {
    if (!user) return;
    void setDictionaryFolder(user.uid, slug, folderId).catch(() => {});
  };

  const createFolderPrompt = async () => {
    if (!user) return;
    const name = window.prompt('Название папки — например, «Культура»');
    if (!name?.trim()) return;
    void createFolder(user.uid, name.trim()).catch(() => {});
  };

  const repeatAll = () => {
    setQueue(shuffled(pool.map((card) => card.slug)));
    setFlipped(false);
  };

  const noteFor = (slug: string): string =>
    user ? dictionaryMap.get(slug)?.note ?? '' : guestNotes[slug] ?? '';

  const openNote = (slug: string) => {
    setNoteSlug(slug);
    setNoteText(noteFor(slug));
    setNoteState('idle');
    setNoteError('');
  };

  const saveNote = async (slug: string) => {
    const value = noteText.trim();
    setNoteState('saving');
    setNoteError('');
    try {
      if (user) {
        await saveWordNote(user.uid, slug, value);
      } else {
        const words = readGuestWords().map((word) =>
          word.slug === slug ? { ...word, note: value || undefined } : word,
        );
        if (!writeGuestWords(words)) throw new Error('Хранилище недоступно');
        setGuestNotes((current) => {
          const next = { ...current };
          if (value) next[slug] = value;
          else delete next[slug];
          return next;
        });
      }
      setNoteState('saved');
      setNoteSlug('');
    } catch (caught) {
      setNoteState('error');
      setNoteError(describeDataError(caught, 'Не удалось сохранить заметку.'));
    }
  };

  const renameFolderPrompt = () => {
    if (!user || !folder) return;
    const current = folders.find((item) => item.id === folder);
    const name = window.prompt('Новое название папки', current?.name ?? '');
    if (!name?.trim()) return;
    void renameFolder(user.uid, folder, name.trim()).catch(() => {});
  };

  const deleteFolderPrompt = () => {
    if (!user || !folder) return;
    if (!window.confirm('Удалить папку? Слова останутся в словаре без папки.')) return;
    const id = folder;
    setFolder('');
    void deleteFolder(user.uid, id).catch(() => {});
  };

  if (failed) {
    return (
      <div className="trainer__done">
        <p className="eyebrow">Тренажёр</p>
        <h2>Не удалось загрузить карточки</h2>
        <p className="trainer__hint">
          Обновите страницу или откройте словарь через{' '}
          <Link className="trainer__link" href="/poisk/">
            поиск
          </Link>
          .
        </p>
      </div>
    );
  }

  if (!cards || (user ? !cloudReady : !restored)) {
    return <p className="trainer__loading">Загружаем карточки…</p>;
  }

  return (
    <div className="trainer">
      <div className="trainer__main">
        <div className="trainer__chips" role="group" aria-label="Фильтр по разделам">
          <button
            type="button"
            className={section === '' ? 'trainer__chip is-active' : 'trainer__chip'}
            onClick={() => setSection('')}
          >
            Все
          </button>
          {sectionList.map((slug) => (
            <button
              key={slug}
              type="button"
              className={section === slug ? 'trainer__chip is-active' : 'trainer__chip'}
              onClick={() => setSection(section === slug ? '' : slug)}
            >
              {sectionTitles.get(slug) ?? 'Словарь'}
            </button>
          ))}
        </div>

        <div className="tabs" role="tablist" aria-label="Режимы тренажёра">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'cards'}
            className={`tabs__btn${tab === 'cards' ? ' is-active' : ''}`}
            onClick={() => setTab('cards')}
          >
            Карточки
            <span className="tabs__count">{queue.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'list'}
            className={`tabs__btn${tab === 'list' ? ' is-active' : ''}`}
            onClick={() => setTab('list')}
          >
            Мой словарь
            <span className="tabs__count">{mine.length}</span>
          </button>
        </div>

        {tab === 'cards' ? (
          current ? (
            <>
              <div className="trainer__stage">
                <div
                  className={`trainer__card${flipped ? ' is-flipped' : ''}`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={flipped}
                  aria-label={`${current.title}. Нажмите, чтобы перевернуть карточку`}
                  onClick={() => setFlipped((value) => !value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setFlipped((value) => !value);
                    }
                  }}
                >
                  <div className="trainer__face trainer__face--front">
                    <span className="trainer__badge">{current.sectionTitle}</span>
                    <span className="trainer__word">
                      <StressedTitle text={current.title} />
                    </span>
                    {current.subtitle && <span className="trainer__grammar">{current.subtitle}</span>}
                    <span className="trainer__hint">Нажмите, чтобы перевернуть</span>
                  </div>
                  <div className="trainer__face trainer__face--back">
                    <span className="trainer__badge">{current.sectionTitle}</span>
                    <span className="trainer__word trainer__word--small">
                      <StressedTitle text={current.title} />
                    </span>
                    {current.excerpt && <span className="trainer__excerpt">{current.excerpt}</span>}
                    <Link
                      className="trainer__link"
                      href={`/${current.slug}/`}
                      onClick={(event) => event.stopPropagation()}
                    >
                      Открыть статью →
                    </Link>
                  </div>
                </div>
              </div>

              {user ? (
                <div className="trainer__grades" role="group" aria-label="Оценка знания слова">
                  <SpeakButton text={current.title} compact />
                  <button
                    type="button"
                    className="trainer__grade trainer__grade--again"
                    onClick={() => rate('again')}
                    disabled={grading}
                  >
                    Снова
                  </button>
                  <button
                    type="button"
                    className="trainer__grade trainer__grade--hard"
                    onClick={() => rate('hard')}
                    disabled={grading}
                  >
                    Трудно
                  </button>
                  <button
                    type="button"
                    className="trainer__grade trainer__grade--good"
                    onClick={() => rate('good')}
                    disabled={grading}
                  >
                    Нормально
                  </button>
                  <button
                    type="button"
                    className="trainer__grade trainer__grade--easy"
                    onClick={() => rate('easy')}
                    disabled={grading}
                  >
                    Легко
                  </button>
                </div>
              ) : (
                <div className="trainer__actions">
                  <SpeakButton text={current.title} compact />
                  <button type="button" className="trainer__btn trainer__btn--repeat" onClick={repeat}>
                    ↺ Повторить
                  </button>
                  <button type="button" className="trainer__btn trainer__btn--known" onClick={know}>
                    ✓ Знаю
                  </button>
                </div>
              )}

              <p className="trainer__hint" style={{ textAlign: 'center' }}>
                {user
                  ? 'Снова — через 10 минут, Трудно — короче, Нормально и Легко — длиннее'
                  : `В очереди ${queue.length} из ${pool.length} · «Повторить» вернёт карточку в конец`}
              </p>
            </>
          ) : (
            <div className="trainer__done">
              <p className="eyebrow">Готово</p>
              <h2>Все слова раздела — знакомые</h2>
              <p className="trainer__hint">
                Отмечено {knownInPool} из {pool.length}. Загляните в «Мой словарь» или начните
                повторение заново.
              </p>
              <div className="trainer__actions" style={{ justifyContent: 'flex-start', marginTop: 6 }}>
                <button type="button" className="trainer__btn trainer__btn--known" onClick={repeatAll}>
                  Повторить все слова
                </button>
                <button
                  type="button"
                  className="trainer__btn trainer__btn--repeat"
                  onClick={() => setTab('list')}
                >
                  Мой словарь
                </button>
              </div>
            </div>
          )
        ) : mine.length ? (
          <>
          <input
            className="trainer__search"
            type="search"
            value={query}
            placeholder="Найти слово в словнике"
            aria-label="Поиск по личному словарю"
            onChange={(event) => setQuery(event.target.value)}
          />
          {user ? (
            <div className="trainer__folders" role="group" aria-label="Папки словаря">
              <button
                type="button"
                className={folder === '' ? 'trainer__chip is-active' : 'trainer__chip'}
                onClick={() => setFolder('')}
              >
                Все
              </button>
              {folders.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={folder === item.id ? 'trainer__chip is-active' : 'trainer__chip'}
                  onClick={() => setFolder(folder === item.id ? '' : item.id)}
                >
                  {item.name}
                </button>
              ))}
              <button
                type="button"
                className="trainer__chip trainer__chip--add"
                onClick={createFolderPrompt}
              >
                + Папка
              </button>
              {folder ? (
                <>
                  <button
                    type="button"
                    className="trainer__chip trainer__chip--action"
                    onClick={renameFolderPrompt}
                  >
                    Переименовать
                  </button>
                  <button
                    type="button"
                    className="trainer__chip trainer__chip--action"
                    onClick={deleteFolderPrompt}
                  >
                    Удалить папку
                  </button>
                </>
              ) : null}
            </div>
          ) : null}
          {visibleMine.length ? (
            <ul className="trainer__list">
              {visibleMine.map((card) => {
                const note = noteFor(card.slug);
                return (
                  <li key={card.slug} className="trainer__list-item">
                    <div className="trainer__list-row">
                      <Link href={`/${card.slug}/`} className="trainer__list-main">
                        <span className="trainer__list-title">{card.title}</span>
                        <span className="trainer__list-meta">
                          {card.sectionTitle}
                          {knownSet.has(card.slug) ? ' · знаю' : ' · в словаре'}
                        </span>
                      </Link>
                      {user && folders.length ? (
                        <select
                          className="trainer__folder-select"
                          aria-label={`Папка для слова ${card.title}`}
                          value={dictionaryMap.get(card.slug)?.folderId ?? ''}
                          onChange={(event) => moveToFolder(card.slug, event.target.value)}
                        >
                          <option value="">Без папки</option>
                          {folders.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                      ) : null}
                      <button
                        type="button"
                        className="trainer__list-remove"
                        onClick={() => remove(card.slug)}
                      >
                        Убрать
                      </button>
                    </div>
                    <div className="trainer__note">
                      {noteSlug === card.slug ? (
                        <>
                          <textarea
                            className="trainer__note-area"
                            value={noteText}
                            rows={3}
                            maxLength={2000}
                            placeholder="Заметка к слову: значение, пример, ассоциация…"
                            onChange={(event) => {
                              setNoteText(event.target.value);
                              setNoteState('idle');
                            }}
                          />
                          <div className="trainer__note-actions">
                            <button
                              type="button"
                              className="trainer__note-btn"
                              onClick={() => saveNote(card.slug)}
                              disabled={noteState === 'saving'}
                            >
                              {noteState === 'saving' ? 'Сохраняем…' : 'Сохранить заметку'}
                            </button>
                            <button
                              type="button"
                              className="trainer__note-btn"
                              onClick={() => {
                                setNoteSlug('');
                                setNoteState('idle');
                              }}
                            >
                              Отмена
                            </button>
                            {noteState === 'error' ? (
                              <span className="form-note form-note--error">{noteError}</span>
                            ) : null}
                          </div>
                        </>
                      ) : (
                        <>
                          {note ? <p className="trainer__note-text">{note}</p> : null}
                          <button
                            type="button"
                            className="trainer__note-open"
                            onClick={() => openNote(card.slug)}
                          >
                            {note ? 'Изменить заметку' : 'Добавить заметку'}
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="trainer__note-empty">
              Ничего не найдено — измените запрос или папку.
            </p>
          )}
          </>
        ) : (
          <div className="trainer__done">
            <p className="eyebrow">Мой словарь</p>
            <h2>Пока пусто</h2>
            <p className="trainer__hint">
              Нажмите «☆ В мой словарь» на странице статьи или отметьте слова как знакомые в
              карточках — они появятся здесь.
            </p>
            <div className="trainer__actions" style={{ justifyContent: 'flex-start', marginTop: 6 }}>
              <Link className="trainer__btn" href="/poisk/">
                Найти статью
              </Link>
            </div>
          </div>
        )}
      </div>

      <aside className="trainer__aside">
        <div className="aside-card">
          <p className="eyebrow">Прогресс</p>
          <div
            className="trainer__bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label="Освоено слов"
          >
            <span style={{ width: `${percent}%` }} />
          </div>
          <p className="trainer__count">
            Знаю {knownInPool} из {pool.length}
          </p>
          <p className="trainer__count trainer__count--muted">
            В моём словаре: {mine.length} · всего слов: {total}
          </p>
          <div className="trainer__reset">
            <button type="button" onClick={resetProgress}>
              {asked ? 'Точно сбросить?' : 'Сбросить прогресс'}
            </button>
            {asked && (
              <button type="button" onClick={() => setAsked(false)}>
                Отмена
              </button>
            )}
          </div>
          {!storageOk && (
            <p className="trainer__note">
              Браузер не разрешил сохранить прогресс — он останется только до перезагрузки.
            </p>
          )}
        </div>

        <div className="aside-card">
          <CardExports
            cards={pool}
            title={section ? sectionTitles.get(section) ?? 'Словарь Урала' : 'Словарь Урала'}
          />
        </div>

        {exportRows.length ? (
          <div className="aside-card">
            <WordExports rows={exportRows} title={exportTitle} />
          </div>
        ) : null}

        {user ? (
          <div className="aside-card">
            <p className="eyebrow">Ошибки</p>
            <p className="trainer__hint">
              {availableMistakes.length
                ? `Слов с ошибками: ${availableMistakes.length}. Повторите их и оцените заново.`
                : 'Ошибок нет. Сюда попадают оценки «Снова» и «Трудно», а также неверные ответы в мини-тестах.'}
            </p>
            {availableMistakes.length ? (
              <button
                type="button"
                className="trainer__btn trainer__btn--repeat"
                onClick={repeatMistakes}
              >
                Повторить ошибки ({availableMistakes.length})
              </button>
            ) : null}
          </div>
        ) : null}

        {user && dictionary.length ? (
          <div className="aside-card">
            <p className="eyebrow">Интервальное повторение</p>
            <p className="trainer__hint">
              {due.length
                ? `Сегодня пора повторить ${due.length} из ${dictionary.length} слов.`
                : 'На сегодня всё повторено — заходите завтра.'}
            </p>
            {due.length ? (
              <button
                type="button"
                className="trainer__btn trainer__btn--known"
                onClick={startDue}
              >
                Повторить сегодня
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="aside-card">
          <p className="eyebrow">Как учить</p>
          <p className="trainer__hint">
            {user
              ? 'Оценивайте слово четырьмя кнопками: от «Снова» до «Легко». Оценки «Снова» и «Трудно» собирают ошибки, «Нормально» и «Легко» убирают слово из ошибок.'
              : 'Без входа «Знаю» убирает слово из очереди, а «Повторить» возвращает карточку в конец. Интервалы повторения и ошибки сохраняются после входа.'}
          </p>
          <div className="aside-card__nav">
            <Link href="/grammatica/">Задания по грамматике</Link>
            <Link href="/leksika/">Задания по лексике</Link>
            <Link href="/poisk/">Поиск по словарю</Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
