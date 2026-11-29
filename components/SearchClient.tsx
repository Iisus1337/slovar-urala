'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { listArticlesOnce } from '@/lib/articles';

export type SearchItem = {
  slug: string;
  title: string;
  subtitle?: string;
  sectionTitle: string;
  text: string;
  href?: string;
};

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

export default function SearchClient({ count }: { count: number }) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<SearchItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;

    const mergeLive = async (base: SearchItem[]) => {
      try {
        const [sections, live] = await Promise.all([
          fetch('/data/sections.json')
            .then((response) => (response.ok ? response.json() : []))
            .catch(() => []),
          listArticlesOnce(),
        ]);
        const titles = new Map<string, string>(
          (sections as { slug: string; title: string }[]).map((section) => [section.slug, section.title]),
        );
        const known = new Set(base.map((item) => item.slug));
        const extra: SearchItem[] = live
          .filter((article) => !known.has(article.slug))
          .map((article) => ({
            slug: article.slug,
            title: article.title,
            subtitle: article.subtitle,
            sectionTitle: titles.get(article.section) ?? 'Словарь',
            text: plain(article.body),
            href: article.isNew ? `/statya/?slug=${encodeURIComponent(article.slug)}` : `/${article.slug}/`,
          }));
        if (alive) setItems([...base, ...extra]);
      } catch {
        /* без новых статей поиск всё равно работает */
      }
    };

    fetch('/search-index.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: SearchItem[]) => {
        if (!alive) return;
        setItems(data);
        void mergeLive(data);
      })
      .catch(() => alive && setFailed(true));

    return () => {
      alive = false;
    };
  }, []);

  const q = norm(query.trim());

  const results = useMemo(() => {
    if (!items || q.length < 2) return [];
    const scored = [];
    for (const item of items) {
      const title = norm(item.title);
      const text = norm(`${item.subtitle || ''} ${item.text}`);
      let score = 0;
      if (title.startsWith(q)) score += 6;
      else if (title.includes(q)) score += 4;
      if (text.includes(q)) score += 2;
      if (score > 0) scored.push({ item, score });
    }
    return scored
      .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'ru'))
      .slice(0, 40)
      .map((s) => s.item);
  }, [items, q]);

  const total = items ? items.length : count;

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

      {failed && <p className="search__hint">Не удалось загрузить поисковый индекс. Обновите страницу.</p>}

      {q.length < 2 ? (
        <p className="search__hint">Поиск идёт по названиям и текстам всех {total} статей словаря.</p>
      ) : !items ? (
        <p className="search__hint">Загрузка индекса…</p>
      ) : results.length === 0 ? (
        <p className="search__hint">Ничего не найдено. Попробуйте другое написание или форму слова.</p>
      ) : (
        <>
          <p className="search__hint">Найдено статей: {results.length}</p>
          <ul className="search__results">
            {results.map((item) => (
              <li key={item.slug}>
                <Link href={item.href ?? `/${item.slug}/`}>
                  <span className="search__badge">{item.sectionTitle}</span>
                  <span className="search__title">{item.title}</span>
                  {item.subtitle && <span className="search__sub">{item.subtitle}</span>}
                  <span className="search__snippet">{item.text.slice(0, 160)}…</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
