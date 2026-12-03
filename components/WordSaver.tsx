'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { deleteDictionary, isInDictionary, upsertDictionary } from '@/lib/learning';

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

type Props = { slug: string; title: string; section?: string };

/**
 * «В мой словарь»: гостю слова хранятся в браузере, ученику — в облачном
 * словаре users/{uid}/dictionary. Оттуда же берёт слова тренажёр.
 */
export default function WordSaver({ slug, title, section }: Props) {
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!user) {
      setSaved(readSaved().includes(slug));
      return;
    }
    let alive = true;
    isInDictionary(user.uid, slug)
      .then((value) => {
        if (alive) setSaved(value);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user, slug]);

  const toggle = async () => {
    if (user) {
      setSaved((value) => !value);
      try {
        if (saved) await deleteDictionary(user.uid, slug);
        else await upsertDictionary(user.uid, { slug, title, section: section ?? '' });
      } catch {
        setSaved((value) => !value);
      }
      return;
    }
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
