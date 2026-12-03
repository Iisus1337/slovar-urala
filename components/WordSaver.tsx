'use client';

import { useEffect, useState } from 'react';

const STORE = 'slovar-urala:trainer:v1';

function readStore(): Record<string, unknown> {
  try {
    const raw = window.localStorage.getItem(STORE);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function readSaved(): string[] {
  const parsed = readStore();
  return Array.isArray(parsed.saved)
    ? parsed.saved.filter((item): item is string => typeof item === 'string')
    : [];
}

/** «В мой словарь»: слова хранятся в браузере, аккаунт не нужен. */
export default function WordSaver({ slug }: { slug: string }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(readSaved().includes(slug));
  }, [slug]);

  const toggle = () => {
    const current = readSaved();
    const has = current.includes(slug);
    const next = has ? current.filter((item) => item !== slug) : [...current, slug];
    try {
      window.localStorage.setItem(STORE, JSON.stringify({ ...readStore(), saved: next }));
      setSaved(!has);
    } catch {
      setSaved(false);
    }
  };

  return (
    <div className="entry__actions">
      <button
        type="button"
        className={`fav-btn${saved ? ' is-saved' : ''}`}
        onClick={toggle}
        aria-pressed={saved}
      >
        <span className="word-btn__icon" aria-hidden>
          {saved ? '✓' : '+'}
        </span>
        {saved ? 'В моём словаре' : 'В мой словарь'}
      </button>
    </div>
  );
}
