'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { readGuestProgress, writeGuestProgress } from '@/lib/local-state';
import { describeDataError, isCompleted, toggleCompleted, type ProgressItem } from '@/lib/userdata';

type Props = {
  slug: string;
  title: string;
  group: string;
  groupHref: string;
};

/**
 * Отметка «задание пройдено». Гость копит прогресс в браузере, ученик —
 * в облаке; при входе локальные отметки переносятся в аккаунт.
 */
export default function ExerciseProgress({ slug, title, group, groupHref }: Props) {
  const { user, ready, configured } = useAuth();
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      setDone(readGuestProgress().some((item) => item.slug === slug));
      return;
    }
    let alive = true;
    isCompleted(user.uid, slug)
      .then((value) => {
        if (alive) setDone(value);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user, slug]);

  if (!configured) return null;

  const onClick = async () => {
    if (!user) {
      const items = readGuestProgress();
      const has = items.some((item) => item.slug === slug);
      const next = has
        ? items.filter((item) => item.slug !== slug)
        : [...items, { slug, title, group, groupHref, completedAt: Date.now() }];
      writeGuestProgress(next);
      setDone(!has);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const next = await toggleCompleted(user.uid, { slug, title, group, groupHref });
      setDone(next);
    } catch (caught) {
      setError(describeDataError(caught, 'Не удалось сохранить прогресс. Попробуйте ещё раз.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="exercise__progress">
      <button
        type="button"
        className={`progress-btn${done ? ' is-done' : ''}`}
        onClick={onClick}
        disabled={busy || !ready}
        aria-pressed={done}
      >
        <span className="progress-btn__mark" aria-hidden>
          {done ? '✓' : '○'}
        </span>
        {done ? 'Задание пройдено' : 'Отметить как пройденное'}
      </button>
      {!user ? (
        <p className="exercise__local-note">Без входа прогресс сохранится в этом браузере.</p>
      ) : null}
      {error && <p className="form-note form-note--error">{error}</p>}
    </div>
  );
}
