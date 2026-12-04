'use client';

import { collection, doc, getDocs, runTransaction } from 'firebase/firestore';
import {
  bumpDay,
  dayKey,
  groupSlug,
  pruneDays,
  type ActivityCounters,
  type ActivityDay,
  type ActivityDays,
} from './activity';
import { firebaseDb } from './firebase';

type ArticleRow = { slug: string; section: string };

/** Версия счётчиков: 2 — профиль пересчитан из старых документов. */
export const COUNTERS_VERSION = 2;

function timestamp(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

function addDay(days: ActivityDays, at: number, field: 'r' | 'e' | 'v'): void {
  if (!at) return;
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return;
  bumpDay(days, dayKey(date), field);
}

/** Сливает дни по максимуму: одно и то же событие не посчитается дважды. */
function mergeDays(base: ActivityDays, extra: ActivityDays): ActivityDays {
  const result: ActivityDays = { ...base };
  for (const [key, day] of Object.entries(extra)) {
    const current: ActivityDay = result[key] ?? {};
    result[key] = {
      r: Math.max(current.r ?? 0, day.r ?? 0),
      e: Math.max(current.e ?? 0, day.e ?? 0),
      v: Math.max(current.v ?? 0, day.v ?? 0),
    };
  }
  return pruneDays(result);
}

/**
 * Один раз пересчитывает счётчики профиля из уже сохранённых документов:
 * прогресс, прочитанное и повторения. Нужно ученикам, чьи данные появились
 * до счётчиков, чтобы дашборд сразу показывал реальный прогресс.
 */
export async function initCounters(uid: string): Promise<void> {
  const db = firebaseDb();
  if (!db) return;

  const [progressSnapshot, readSnapshot, reviewSnapshot] = await Promise.all([
    getDocs(collection(db, 'users', uid, 'progress')),
    getDocs(collection(db, 'users', uid, 'read')),
    getDocs(collection(db, 'users', uid, 'reviews')),
  ]);

  const counters: ActivityCounters = {
    reads: 0,
    exercises: 0,
    reviews: 0,
    mistakes: 0,
    bySection: {},
    byGroup: {},
  };
  const days: ActivityDays = {};

  if (readSnapshot.size) {
    let rows: ArticleRow[] = [];
    try {
      const response = await fetch('/data/articles.json');
      if (!response.ok) return;
      rows = (await response.json()) as ArticleRow[];
    } catch {
      return;
    }
    if (!Array.isArray(rows)) return;
    const bySlug = new Map(rows.map((row) => [row.slug, row.section]));

    for (const item of readSnapshot.docs) {
      const data = item.data();
      counters.reads += 1;
      const section = typeof data.slug === 'string' ? bySlug.get(data.slug) : undefined;
      if (section) counters.bySection[section] = (counters.bySection[section] ?? 0) + 1;
      addDay(days, timestamp(data.readAt), 'r');
    }
  }

  for (const item of progressSnapshot.docs) {
    const data = item.data();
    counters.exercises += 1;
    const group = typeof data.groupHref === 'string' ? groupSlug(data.groupHref) : '';
    if (group) counters.byGroup[group] = (counters.byGroup[group] ?? 0) + 1;
    addDay(days, timestamp(data.completedAt), 'e');
  }

  for (const item of reviewSnapshot.docs) {
    counters.reviews += 1;
    addDay(days, timestamp(item.data().lastReviewedAt), 'v');
  }

  await runTransaction(db, async (transaction) => {
    const ref = doc(db, 'users', uid);
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists()) return;

    const profile = snapshot.data();
    const version = typeof profile.countersVersion === 'number' ? profile.countersVersion : 0;
    if (version >= COUNTERS_VERSION) return;

    transaction.update(ref, {
      counters,
      days: mergeDays((profile.days ?? {}) as ActivityDays, days),
      countersVersion: COUNTERS_VERSION,
      updatedAt: Date.now(),
    });
  });
}
