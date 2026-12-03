'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { listPublishedArticlesOnce } from '@/lib/articles';

export type SearchItem = {
  slug: string;
  title: string;
  subtitle?: string;
  section?: string;
  sectionTitle: string;
  text: string;
  href?: string;
};

type MetaItem = {
  slug: string;
  title: string;
  subtitle?: string;
  section?: string;
  sectionTitle: string;
};

type MetaFile = { version: number; count: number; items: MetaItem[] };

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Markdown → простой текст для сниппета. */
function plain(md: string): string {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Первая буква заголовка — имя файла с текстами (как в scripts/build-search-index.mjs). */
function bucketOf(item: { title: string }): string {
  const match = item.title.normalize('NFC').toUpperCase().match(/[А-ЯЁA-Z]/);
  return (match ? match[0] : '_').toLowerCase();
}

function escapeRegexChar(ch: string): string {
  return ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Подсветка: между буквами запроса допускаем знаки ударения («агат» → «АГА́Т»). */
function matchPattern(query: string): RegExp | null {
  const letters = [...norm(query)];
  if (letters.length < 2) return null;
  const body = letters
    .map((ch) => (/\s/.test(ch) ? '\\s+' : `${escapeRegexChar(ch)}[\\u0300-\\u036f]*`))
    .join('');
  try {
    // Скобки нужны, чтобы split вернул и сами совпадения — по ним строится подсветка.
    return new RegExp(`(${body})`, 'giu');
  } catch {
    return null;
  }
}

function snippetOf(text: string, pattern: RegExp | null): string {
  if (!text) return '';
  const limit = 170;
  if (!pattern) return text.slice(0, limit);
  const re = new RegExp(pattern.source, pattern.flags);
  const match = re.exec(text);
  if (!match) return text.slice(0, limit);
  const start = Math.max(0, match.index - 50);
  const end = Math.min(text.length, match.index + match[0].length + 80);
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
}

function Highlight({ text, pattern }: { text: string; pattern: RegExp | null }) {
  if (!pattern || !text) return <>{text}</>;
  const parts = text.split(pattern);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? <mark key={index}>{part}</mark> : <span key={index}>{part}</span>,
      )}
    </>
  );
}

export default function SearchClient({ count }: { count: number }) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<SearchItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [sectionFilter, setSectionFilter] = useState('');
  const [sectionOrder, setSectionOrder] = useState<string[]>([]);
  const [randomSlug, setRandomSlug] = useState<string | null>(null);
  const [textVersion, setTextVersion] = useState(0);

  const textsRef = useRef<Record<string, string>>({});
  const loadedBuckets = useRef(new Set<string>());
  const aliveRef = useRef(true);
  const liveMerged = useRef(false);
  const warmed = useRef(false);

  const q = norm(query.trim());

  /* ------------------------------ загрузка ------------------------------ */

  useEffect(() => {
    aliveRef.current = true;

    const loadLegacy = () => {
      fetch('/search-index.json')
        .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
        .then((data: SearchItem[]) => {
          if (aliveRef.current) setItems(data);
        })
        .catch(() => {
          if (aliveRef.current) setFailed(true);
        });
    };

    fetch('/data/search/meta.json')
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((data: MetaFile) => {
        if (!aliveRef.current) return;
        if (!Array.isArray(data.items) || data.items.length === 0) {
          loadLegacy();
          return;
        }
        setItems(
          data.items.map((item) => ({
            slug: item.slug,
            title: item.title,
            subtitle: item.subtitle || undefined,
            section: item.section,
            sectionTitle: item.sectionTitle,
            text: '',
          })),
        );
      })
      .catch(loadLegacy);

    fetch('/data/sections.json')
      .then((response) => (response.ok ? response.json() : []))
      .then((list: { title: string }[]) => {
        if (aliveRef.current) setSectionOrder(list.map((entry) => entry.title));
      })
      .catch(() => {
        /* порядок разделов не критичен */
      });

    return () => {
      aliveRef.current = false;
    };
  }, []);

  /* Статьи, созданные в конструкторе: дополняют индекс без пересборки. */
  useEffect(() => {
    if (!items || liveMerged.current) return;
    liveMerged.current = true;

    void (async () => {
      try {
        const [sections, live] = await Promise.all([
          fetch('/data/sections.json')
            .then((response) => (response.ok ? response.json() : []))
            .catch(() => []),
          listPublishedArticlesOnce(),
        ]);
        if (!aliveRef.current) return;
        const titles = new Map<string, string>(
          (sections as { slug: string; title: string }[]).map((section) => [section.slug, section.title]),
        );
        setItems((prev) => {
          if (!prev) return prev;
          const known = new Set(prev.map((item) => item.slug));
          const extra: SearchItem[] = live
            .filter((article) => !known.has(article.slug))
            .map((article) => ({
              slug: article.slug,
              title: article.title,
              subtitle: article.subtitle,
              section: article.section,
              sectionTitle: titles.get(article.section) ?? 'Словарь',
              text: plain(article.body),
              href: article.isNew ? `/statya/?slug=${encodeURIComponent(article.slug)}` : `/${article.slug}/`,
            }));
          return extra.length ? [...prev, ...extra] : prev;
        });
      } catch {
        /* без новых статей поиск всё равно работает */
      }
    })();
  }, [items]);

  /* Тексты статей: свои буквы — сразу, остальные — фоном после первого запроса. */
  const loadBucket = useCallback(async (bucket: string) => {
    if (loadedBuckets.current.has(bucket)) return;
    loadedBuckets.current.add(bucket);
    try {
      const response = await fetch(`/data/search/text/${encodeURIComponent(bucket)}.json`);
      if (!response.ok) return;
      const data = (await response.json()) as Record<string, string>;
      if (!aliveRef.current) return;
      Object.assign(textsRef.current, data);
      setTextVersion((version) => version + 1);
    } catch {
      /* файл буквы не загрузился — поиск по названиям продолжает работать */
    }
  }, []);

  useEffect(() => {
    if (!items || q.length < 2) return;
    const buckets = new Set<string>();
    for (const word of q.split(/\s+/)) {
      const first = word.match(/[\p{L}\p{N}]/u);
      buckets.add(first ? first[0] : '_');
    }
    for (const bucket of buckets) void loadBucket(bucket);
  }, [items, q, loadBucket]);

  useEffect(() => {
    if (!items || q.length < 2 || warmed.current) return;
    warmed.current = true;
    const buckets = new Set(items.map((item) => bucketOf(item)));
    const timer = setTimeout(() => {
      void (async () => {
        for (const bucket of buckets) {
          if (!aliveRef.current) return;
          await loadBucket(bucket);
        }
      })();
    }, 400);
    return () => clearTimeout(timer);
  }, [items, q, loadBucket]);

  /* ------------------------------ результаты ------------------------------ */

  const sections = useMemo(() => {
    if (!items) return [];
    const present = new Set(items.map((item) => item.sectionTitle).filter(Boolean));
    const ordered = sectionOrder.filter((title) => present.has(title));
    const rest = [...present]
      .filter((title) => !sectionOrder.includes(title))
      .sort((a, b) => a.localeCompare(b, 'ru'));
    return [...ordered, ...rest];
  }, [items, sectionOrder]);

  const pattern = useMemo(() => (q.length >= 2 ? matchPattern(query) : null), [q, query]);

  const results = useMemo(() => {
    if (!items || q.length < 2) return [];
    const scored = [];
    for (const item of items) {
      if (sectionFilter && item.sectionTitle !== sectionFilter) continue;
      const title = norm(item.title);
      const rest = norm(`${item.subtitle || ''} ${textsRef.current[item.slug] ?? item.text}`);
      let score = 0;
      if (title.startsWith(q)) score += 6;
      else if (title.includes(q)) score += 4;
      if (rest.includes(q)) score += 2;
      if (score > 0) scored.push({ item, score });
    }
    return scored
      .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'ru'))
      .slice(0, 40)
      .map((s) => s.item);
  }, [items, q, sectionFilter, textVersion]);

  const total = items ? items.length : count;

  const randomItem = useMemo(
    () => (randomSlug && items ? items.find((item) => item.slug === randomSlug) : undefined),
    [items, randomSlug],
  );

  const pickRandom = useCallback(() => {
    if (!items || items.length === 0) return;
    setRandomSlug(items[Math.floor(Math.random() * items.length)].slug);
  }, [items]);

  return (
    <div className="search">
      <label className="search__field">
        <span className="visually-hidden">Поиск по словарю</span>
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Введите слово: малахит, Бажов, Исеть…"
        />
      </label>

      {items && sections.length > 1 && (
        <div className="search__sections" role="group" aria-label="Фильтр по разделам">
          <button
            type="button"
            className={sectionFilter === '' ? 'search__chip search__chip--active' : 'search__chip'}
            onClick={() => setSectionFilter('')}
          >
            Все разделы
          </button>
          {sections.map((title) => (
            <button
              key={title}
              type="button"
              className={sectionFilter === title ? 'search__chip search__chip--active' : 'search__chip'}
              onClick={() => setSectionFilter(sectionFilter === title ? '' : title)}
            >
              {title}
            </button>
          ))}
        </div>
      )}

      {failed && <p className="search__hint">Не удалось загрузить поисковый индекс. Обновите страницу.</p>}

      {q.length < 2 ? (
        <>
          <p className="search__hint">Поиск идёт по названиям и текстам всех {total} статей словаря.</p>
          <button type="button" className="search__random" onClick={pickRandom}>
            Случайное слово
          </button>
          {randomItem && (
            <Link className="search__random-result" href={randomItem.href ?? `/${randomItem.slug}/`}>
              {randomItem.title}
            </Link>
          )}
        </>
      ) : !items ? (
        <p className="search__hint">Загрузка индекса…</p>
      ) : results.length === 0 ? (
        <p className="search__hint">Ничего не найдено. Попробуйте другое написание или форму слова.</p>
      ) : (
        <>
          <p className="search__hint">Найдено статей: {results.length}</p>
          <ul className="search__results">
            {results.map((item) => {
              const snippet = snippetOf(textsRef.current[item.slug] ?? item.text, pattern);
              return (
                <li key={item.slug}>
                  <Link href={item.href ?? `/${item.slug}/`}>
                    <span className="search__badge">{item.sectionTitle}</span>
                    <span className="search__title">
                      <Highlight text={item.title} pattern={pattern} />
                    </span>
                    {item.subtitle && (
                      <span className="search__sub">
                        <Highlight text={item.subtitle} pattern={pattern} />
                      </span>
                    )}
                    {snippet && (
                      <span className="search__snippet">
                        <Highlight text={snippet} pattern={pattern} />
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
