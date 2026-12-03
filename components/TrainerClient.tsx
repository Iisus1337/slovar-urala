'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import SpeakButton from '@/components/SpeakButton';
import StressedTitle from '@/components/StressedTitle';

export type TrainerCard = {
  slug: string;
  title: string;
  subtitle: string;
  section: string;
  sectionTitle: string;
  excerpt: string;
};

const STORE = 'slovar-urala:trainer:v1';

type Store = { known: string[]; saved: string[] };

const EMPTY: Store = { known: [], saved: [] };

const stringList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

function readStore(): Store {
  try {
    const raw = window.localStorage.getItem(STORE);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as { known?: unknown; saved?: unknown };
    return { known: stringList(parsed.known), saved: stringList(parsed.saved) };
  } catch {
    return EMPTY;
  }
}

function writeStore(next: Store): boolean {
  try {
    window.localStorage.setItem(STORE, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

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
    const store = readStore();
    setKnown(store.known);
    setSaved(store.saved);
    setRestored(true);
  }, []);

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

  const mine = useMemo(() => {
    const set = new Set([...saved, ...known]);
    return (cards ?? []).filter((card) => set.has(card.slug));
  }, [cards, saved, known]);

  const total = cards?.length ?? count;

  const persist = useCallback((next: Store) => {
    if (!writeStore(next)) setStorageOk(false);
  }, []);

  const know = () => {
    if (!current) return;
    const nextKnown = knownSet.has(current.slug) ? known : [...known, current.slug];
    setKnown(nextKnown);
    persist({ known: nextKnown, saved });
    setQueue((list) => list.slice(1));
    setFlipped(false);
  };

  const repeat = () => {
    if (!current) return;
    setQueue((list) => (list.length <= 1 ? list : [...list.slice(1), list[0]]));
    setFlipped(false);
  };

  const remove = (slug: string) => {
    const nextKnown = known.filter((item) => item !== slug);
    const nextSaved = saved.filter((item) => item !== slug);
    setKnown(nextKnown);
    setSaved(nextSaved);
    persist({ known: nextKnown, saved: nextSaved });
  };

  const resetProgress = () => {
    if (!asked) {
      setAsked(true);
      return;
    }
    setAsked(false);
    setKnown([]);
    persist({ known: [], saved });
    startQueue([]);
  };

  const repeatAll = () => {
    setQueue(shuffled(pool.map((card) => card.slug)));
    setFlipped(false);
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

  if (!cards) {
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

              <div className="trainer__actions">
                <SpeakButton text={current.title} compact />
                <button type="button" className="trainer__btn trainer__btn--repeat" onClick={repeat}>
                  ↺ Повторить
                </button>
                <button type="button" className="trainer__btn trainer__btn--known" onClick={know}>
                  ✓ Знаю
                </button>
              </div>

              <p className="trainer__hint" style={{ textAlign: 'center' }}>
                В очереди {queue.length} из {pool.length} · «Повторить» вернёт карточку в конец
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
          <ul className="trainer__list">
            {mine.map((card) => (
              <li key={card.slug} className="trainer__list-item">
                <Link href={`/${card.slug}/`} className="trainer__list-main">
                  <span className="trainer__list-title">{card.title}</span>
                  <span className="trainer__list-meta">
                    {card.sectionTitle}
                    {knownSet.has(card.slug) ? ' · знаю' : ' · в словаре'}
                  </span>
                </Link>
                <button
                  type="button"
                  className="trainer__list-remove"
                  onClick={() => remove(card.slug)}
                >
                  Убрать
                </button>
              </li>
            ))}
          </ul>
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
          <p className="eyebrow">Как учить</p>
          <p className="trainer__hint">
            «Знаю» убирает слово из очереди до следующего повторения. «Повторить» возвращает
            карточку в конец очереди.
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
