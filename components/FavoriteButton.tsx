'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { describeDataError, isFavorite, toggleFavorite } from '@/lib/userdata';

type Props = {
  slug: string;
  title: string;
  section?: string;
  sectionHref?: string;
};

/** Кнопка «В избранное» на странице словарной статьи. */
export default function FavoriteButton({ slug, title, section, sectionHref }: Props) {
  const { user, ready, configured } = useAuth();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (!user) {
      setSaved(false);
      return;
    }
    let alive = true;
    isFavorite(user.uid, slug)
      .then((value) => {
        if (alive) setSaved(value);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user, slug]);

  if (!configured) return null;

  const onClick = async () => {
    if (!user) {
      router.push('/vhod/');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const next = await toggleFavorite(user.uid, { slug, title, section, sectionHref });
      setSaved(next);
    } catch (caught) {
      setError(describeDataError(caught, 'Не удалось сохранить статью. Попробуйте ещё раз.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="entry__actions">
      <button
        type="button"
        className={`fav-btn${saved ? ' is-saved' : ''}`}
        onClick={onClick}
        disabled={busy || !ready}
        aria-pressed={saved}
      >
        <span className="fav-btn__icon" aria-hidden>
          {saved ? '★' : '☆'}
        </span>
        {saved ? 'В избранном' : 'В избранное'}
      </button>
      {error && <p className="form-note form-note--error">{error}</p>}
    </div>
  );
}
