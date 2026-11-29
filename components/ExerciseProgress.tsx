'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { describeDataError, isCompleted, toggleCompleted } from '@/lib/userdata';

type Props = {
  slug: string;
  title: string;
  group: string;
  groupHref: string;
};

/** Отметка «задание пройдено» — попадает в личный кабинет. */
export default function ExerciseProgress({ slug, title, group, groupHref }: Props) {
  const { user, ready, configured } = useAuth();
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (!user) {
      setDone(false);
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
      router.push('/vhod/');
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
      {error && <p className="form-note form-note--error">{error}</p>}
    </div>
  );
}
