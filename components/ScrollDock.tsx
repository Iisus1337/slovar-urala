'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type QuickItem = {
  slug: string;
  title: string;
  subtitle?: string;
  sectionTitle: string;
};

type MetaFile = { items?: QuickItem[] };

const norm = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/**
 * Плавающие кнопки «наверх» и быстрый поиск. Появляются после прокрутки,
 * поиск открывается поповером поверх страницы и ищет по индексу словаря.
 */
export default function ScrollDock() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<QuickItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 560);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  const openSearch = useCallback(() => {
    setQuery('');
    setOpen(true);
  }, []);

  /* Escape закрывает, «/» открывает быстрый поиск с клавиатуры. */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable),
      );

      if (event.key === 'Escape' && open) {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (!typing && !open && event.key === '/') {
        event.preventDefault();
        setOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  /* Пока окно открыто, страница не прокручивается под ним. */
  useEffect(() => {
    if (!open) return;

    const root = document.documentElement;
    const gap = window.innerWidth - root.clientWidth;
    const previousOverflow = root.style.overflow;
    const previousPadding = document.body.style.paddingRight;

    root.style.overflow = 'hidden';
    if (gap > 0) document.body.style.paddingRight = `${gap}px`;

    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);

    return () => {
      root.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPadding;
      window.clearTimeout(timer);
    };
  }, [open]);

  /* Индекс грузим при первом открытии, а не вместе со страницей. */
  useEffect(() => {
    if (!open || items) return;
    let alive = true;
    fetch('/data/search/meta.json')
      .then((response) =>
        response.ok ? response.json() : Promise.reject(new Error(String(response.status))),
      )
      .then((data: MetaFile) => {
        if (alive) setItems(Array.isArray(data.items) ? data.items : []);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [open, items]);

  const q = norm(query.trim());

  const results = useMemo(() => {
    if (!items || q.length < 2) return [];
    const scored: { item: QuickItem; score: number }[] = [];
    for (const item of items) {
      const title = norm(item.title);
      const subtitle = norm(item.subtitle ?? '');
      let score = 0;
      if (title.startsWith(q)) score = 3;
      else if (title.includes(q)) score = 2;
      else if (subtitle.includes(q)) score = 1;
      if (score) scored.push({ item, score });
    }
    return scored
      .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'ru'))
      .slice(0, 7)
      .map((entry) => entry.item);
  }, [items, q]);

  const openItem = (item: QuickItem) => {
    setOpen(false);
    router.push(`/${item.slug}/`);
  };

  return (
    <>
      <div className={`scroll-dock${visible ? ' is-visible' : ''}`}>
        <button
          type="button"
          className="scroll-dock__btn scroll-dock__btn--search"
          onClick={openSearch}
          aria-label="Поиск по словарю"
          aria-haspopup="dialog"
          aria-keyshortcuts="/"
          title="Поиск по словарю — клавиша /"
        >
          <svg width="19" height="19" viewBox="0 0 20 20" fill="none" aria-hidden>
            <circle cx="8.5" cy="8.5" r="5.75" stroke="currentColor" strokeWidth="1.6" />
            <path d="M12.8 12.8 17 17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
        <button
          type="button"
          className="scroll-dock__btn"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Наверх"
          title="Наверх"
        >
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden>
            <path
              d="M10 16V4M4.8 9.2 10 4l5.2 5.2"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      {open ? (
        <div className="quick-search">
          <button
            type="button"
            className="quick-search__backdrop"
            onClick={close}
            aria-label="Закрыть поиск"
          />

          <div
            className="quick-search__panel"
            role="dialog"
            aria-modal="true"
            aria-label="Поиск по словарю"
          >
            <div className="quick-search__head">
              <div>
                <p className="quick-search__eyebrow">Словарь Урала</p>
                <h2 className="quick-search__title">Быстрый поиск</h2>
              </div>
              <button
                type="button"
                className="quick-search__close"
                onClick={close}
                aria-label="Закрыть"
                title="Закрыть"
              >
                ×
              </button>
            </div>

            <label className="quick-search__field">
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden>
                <circle cx="8.5" cy="8.5" r="5.75" stroke="currentColor" strokeWidth="1.6" />
                <path d="M12.8 12.8 17 17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <span className="visually-hidden">Поиск по словарю</span>
              <input
                ref={inputRef}
                type="search"
                value={query}
                placeholder="Слово, имя, место…"
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && results[0]) {
                    event.preventDefault();
                    openItem(results[0]);
                  }
                }}
              />
            </label>

            {q.length < 2 ? (
              <p className="quick-search__hint">
                Введите хотя бы две буквы — покажем статьи словаря. Клавиша «/» открывает окно с
                любой страницы.
              </p>
            ) : failed ? (
              <p className="quick-search__hint">
                Не удалось загрузить индекс.{' '}
                <Link href="/poisk/" onClick={close}>
                  Открыть поиск
                </Link>
                .
              </p>
            ) : !items ? (
              <p className="quick-search__hint">Загружаем словарь…</p>
            ) : results.length === 0 ? (
              <p className="quick-search__hint">Ничего не найдено. Попробуйте другую форму слова.</p>
            ) : (
              <ul className="quick-search__results">
                {results.map((item) => (
                  <li key={item.slug}>
                    <Link href={`/${item.slug}/`} className="quick-search__item" onClick={close}>
                      <span className="quick-search__section">{item.sectionTitle}</span>
                      <span className="quick-search__item-title">{item.title}</span>
                      {item.subtitle ? (
                        <span className="quick-search__sub">{item.subtitle}</span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <div className="quick-search__foot">
              <Link href="/poisk/" onClick={close}>
                Расширенный поиск →
              </Link>
              <span>Enter — открыть первую статью</span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
