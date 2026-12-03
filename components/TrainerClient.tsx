'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import CardExports from '@/components/CardExports';
import SpeakButton from '@/components/SpeakButton';
import StressedTitle from '@/components/StressedTitle';
import {
  createFolder,
  deleteDictionary,
  gradeReview,
  resetReviews,
  setDictionaryFolder,
  setDictionaryKnown,
  subscribeDictionary,
  subscribeFolders,
  subscribeReviews,
  touchStreak,
  upsertDictionary,
  type DictionaryEntry,
  type Folder,
  type ReviewCard,
} from '@/lib/learning';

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
  const { user } = useAuth();
  const [dictionary, setDictionary] = useState<DictionaryEntry[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [reviews, setReviews] = useState<ReviewCard[]>([]);
  const [folder, setFolder] = useState('');
  const [cloudReady, setCloudReady] = useState(false);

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

  // Вошедшему ученику словарь, папки и повторения приходят из облака.
  useEffect(() => {
    if (!user) {
      setDictionary([]);
      setFolders([]);
      setReviews([]);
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
    return () => {
      stopDictionary();
      stopFolders();
      stopReviews();
    };
  }, [user]);

  // Первый вход: переносим локальные карточки в облачный словарь.
  const merged = useRef(false);
  useEffect(() => {
    if (!user || !cards || merged.current) return;
    merged.current = true;
    const store = readStore();
    const slugs = [...new Set([...store.saved, ...store.known])];
    if (!slugs.length) return;
    (async () => {
      for (const slug of slugs) {
        const card = cards.find((item) => item.slug === slug);
        await upsertDictionary(user.uid, {
          slug,
          title: card?.title ?? slug,
          section: card?.section ?? '',
          known: store.known.includes(slug),
        });
      }
      writeStore({ known: [], saved: [] });
    })().catch(() => {});
  }, [user, cards]);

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

  const due = useMemo(
    () => reviews.filter((review) => review.dueAt <= Date.now()),
    [reviews],
  );

  const total = cards?.length ?? count;

  const persist = useCallback((next: Store) => {
    if (!writeStore(next)) setStorageOk(false);
  }, []);

  const know = () => {
    if (!current) return;
    const nextKnown = knownSet.has(current.slug) ? known : [...known, current.slug];
    setKnown(nextKnown);
    if (user) {
      void upsertDictionary(user.uid, {
        slug: current.slug,
        title: current.title,
        section: current.section,
        known: true,
        folderId: dictionaryMap.get(current.slug)?.folderId,
      }).catch(() => {});
      void gradeReview(user.uid, current.slug, 'good').catch(() => {});
      void touchStreak(user.uid).catch(() => {});
    } else {
      persist({ known: nextKnown, saved });
    }
    setQueue((list) => list.slice(1));
    setFlipped(false);
  };

  const repeat = () => {
    if (!current) return;
    if (user) void gradeReview(user.uid, current.slug, 'again').catch(() => {});
    setQueue((list) => (list.length <= 1 ? list : [...list.slice(1), list[0]]));
    setFlipped(false);
  };

  const remove = (slug: string) => {
    const nextKnown = known.filter((item) => item !== slug);
    const nextSaved = saved.filter((item) => item !== slug);
    setKnown(nextKnown);
    setSaved(nextSaved);
    if (user) void deleteDictionary(user.uid, slug).catch(() => {});
    else persist({ known: nextKnown, saved: nextSaved });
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
      persist({ known: [], saved });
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
          <>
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
            </div>
          ) : null}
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
              </li>
            ))}
          </ul>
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
