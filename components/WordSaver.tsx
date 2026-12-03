'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { deleteDictionary, isInDictionary, upsertDictionary } from '@/lib/learning';
import { readGuestWords, writeGuestWords } from '@/lib/local-state';

function readSaved(): string[] {
  return readGuestWords().map((word) => word.slug);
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
    const current = readGuestWords();
    const has = current.some((word) => word.slug === slug);
    const next = has
      ? current.filter((word) => word.slug !== slug)
      : [...current, { slug, known: false, addedAt: Date.now() }];
    setSaved(!has && writeGuestWords(next));
    if (has) writeGuestWords(next);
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
