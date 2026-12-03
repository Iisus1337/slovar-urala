'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { describeDataError, isCompleted, mergeProgress, toggleCompleted, type ProgressItem } from '@/lib/userdata';
import { touchStreak } from '@/lib/learning';

const STORE = 'slovar-urala:progress:v1';

type Props = {
  slug: string;
  title: string;
  group: string;
  groupHref: string;
};

function readLocal(): ProgressItem[] {
  try {
    const raw = window.localStorage.getItem(STORE);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ProgressItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as ProgressItem).slug === 'string' &&
        typeof (item as ProgressItem).title === 'string',
    );
  } catch {
    return [];
  }
}

function writeLocal(items: ProgressItem[]): void {
  try {
    window.localStorage.setItem(STORE, JSON.stringify(items.slice(0, 500)));
  } catch {
    /* место в браузере закончилось — прогресс останется в памяти */
  }
}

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
      setDone(readLocal().some((item) => item.slug === slug));
      return;
    }
    let alive = true;
    (async () => {
      const local = readLocal();
      if (local.length) {
        await mergeProgress(user.uid, local);
        writeLocal([]);
      }
      const value = await isCompleted(user.uid, slug);
      if (alive) setDone(value);
    })().catch(() => {});
    return () => {
      alive = false;
    };
  }, [user, slug]);

  if (!configured) return null;

  const onClick = async () => {
    if (!user) {
      const items = readLocal();
      const has = items.some((item) => item.slug === slug);
      const next = has
        ? items.filter((item) => item.slug !== slug)
        : [...items, { slug, title, group, groupHref, completedAt: Date.now() }];
      writeLocal(next);
      setDone(!has);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const next = await toggleCompleted(user.uid, { slug, title, group, groupHref });
      setDone(next);
      if (next) void touchStreak(user.uid).catch(() => {});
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
