'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { articleHref, listPublishedArticlesOnce } from '@/lib/articles';
import { sortLetters } from '@/lib/alphabet';

type Item = { slug: string; title: string; subtitle?: string; letter: string; isNew?: boolean };

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Первая кириллическая буква названия — для алфавитной группировки. */
function letterOf(title: string): string {
  const match = title.normalize('NFC').toUpperCase().match(/[А-ЯЁA-Z]/);
  return match ? match[0] : '#';
}

export default function SectionBrowser({ entries, section }: { entries: Item[]; section?: string }) {
  const [live, setLive] = useState<Item[]>([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!section) return;
    let alive = true;
    listPublishedArticlesOnce()
      .then((items) => {
        if (!alive) return;
        setLive(
          items
            .filter((item) => item.section === section)
            .map((item) => ({
              slug: item.slug,
              title: item.title,
              subtitle: item.subtitle,
              letter: letterOf(item.title),
              isNew: Boolean(item.isNew),
            })),
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [section]);

  const all = useMemo(() => {
    const known = new Set(entries.map((entry) => entry.slug));
    return [...entries, ...live.filter((item) => !known.has(item.slug))].sort((a, b) =>
      a.title.localeCompare(b.title, 'ru'),
    );
  }, [entries, live]);

  const letters = useMemo(() => sortLetters([...new Set(all.map((e) => e.letter))]), [all]);

  const filtered = useMemo(() => {
    const q = norm(query.trim());
    if (!q) return all;
    return all.filter((e) => norm(`${e.title} ${e.subtitle || ''}`).includes(q));
  }, [all, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, Item[]>();
    for (const item of filtered) {
      const list = map.get(item.letter) || [];
      list.push(item);
      map.set(item.letter, list);
    }
    return [...map.entries()];
  }, [filtered]);

  return (
    <div className="browser">
      <div className="browser__controls">
        <div className="alphabet" aria-label="Алфавитный указатель">
          {letters.map((letter) => (
            <a key={letter} href={`#letter-${letter}`} className="alphabet__item">
              {letter}
            </a>
          ))}
        </div>
        <label className="filter">
          <span className="visually-hidden">Фильтр по названию</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Фильтр по названию…"
          />
        </label>
      </div>

      {query.trim() && (
        <p className="browser__count">
          Найдено: {filtered.length}
          {filtered.length === 0 ? ' — попробуйте другое написание' : ''}
        </p>
      )}

      {grouped.map(([letter, items]) => (
        <section key={letter} className="letter-group" id={`letter-${letter}`}>
          <h2 className="letter-group__title">{letter}</h2>
          <ul className="entry-list">
            {items.map((item) => (
              <li key={item.slug}>
                <Link href={articleHref(item.slug, item.isNew)} className="entry-list__link">
                  <span className="entry-list__title">{item.title}</span>
                  {item.subtitle && <span className="entry-list__sub">{item.subtitle}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
