'use client';

import { doc, getDoc, onSnapshot, setDoc, type Unsubscribe } from 'firebase/firestore';
import { firebaseDb } from './firebase';
import { dayKey, emptyDistribution, previousDay } from './slovoli';

/**
 * Статистика «Словоли». Гость хранит её в браузере, ученик — ещё и в профиле
 * users/{uid}: поле slovoli. Правила Firestore менять не нужно — владелец может
 * обновлять свой документ, а role и email при этом не меняются.
 */
export type SlovoliStats = {
  /** Всего сыгранных раундов. */
  games: number;
  wins: number;
  /** Текущая серия побед в «Слове дня». */
  streak: number;
  bestStreak: number;
  /** Победы по попыткам: индекс 0 — победа с первой попытки. */
  distribution: number[];
  /** Победные дни «Слова дня»: день → число попыток. */
  days: Record<string, number>;
  /** Чей это локальный слой: '' — гость, иначе uid. */
  owner: string;
};

const KEY = 'slovar-urala:slovoli:v1';

export function emptyStats(): SlovoliStats {
  return {
    games: 0,
    wins: 0,
    streak: 0,
    bestStreak: 0,
    distribution: emptyDistribution(),
    days: {},
    owner: '',
  };
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

/** Приводит данные из браузера или Firestore к известной форме. */
export function normalizeStats(value: unknown): SlovoliStats {
  const source = (value ?? {}) as Partial<SlovoliStats>;
  const distribution = emptyDistribution();
  if (Array.isArray(source.distribution)) {
    for (let index = 0; index < distribution.length; index += 1) {
      distribution[index] = count(source.distribution[index]);
    }
  }
  const days: Record<string, number> = {};
  if (source.days && typeof source.days === 'object') {
    for (const [day, attempts] of Object.entries(source.days)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
      const value = count(attempts);
      if (value >= 1 && value <= 6) days[day] = value;
    }
  }
  const clean: SlovoliStats = {
    games: count(source.games),
    wins: count(source.wins),
    streak: count(source.streak),
    bestStreak: count(source.bestStreak),
    distribution,
    days,
    owner: typeof source.owner === 'string' ? source.owner : '',
  };
  if (clean.wins > clean.games) clean.wins = clean.games;
  return clean;
}

export function readStats(): SlovoliStats {
  if (typeof window === 'undefined') return emptyStats();
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? normalizeStats(JSON.parse(raw)) : emptyStats();
  } catch {
    return emptyStats();
  }
}

export function writeStats(stats: SlovoliStats): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(stats));
    return true;
  } catch {
    return false;
  }
}

/** Длина серии, которая заканчивается этим днём. */
function chainEndingAt(days: Record<string, number>, day: string): number {
  let length = 0;
  let cursor = day;
  while (days[cursor] !== undefined && length < 3650) {
    length += 1;
    cursor = previousDay(cursor);
  }
  return length;
}

/** Серия считается, если победа была сегодня или вчера. */
export function currentStreak(days: Record<string, number>, today = dayKey()): number {
  const todayChain = chainEndingAt(days, today);
  return todayChain > 0 ? todayChain : chainEndingAt(days, previousDay(today));
}

export type RoundResult = {
  mode: 'daily' | 'free';
  won: boolean;
  attempts: number;
  day: string;
};

/**
 * Записывает раунд. «Слово дня» засчитывается один раз за день: повторная
 * загрузка страницы или восстановленный раунд статистику не удваивают.
 */
export function recordResult(
  stats: SlovoliStats,
  result: RoundResult,
  today: string = dayKey(),
): SlovoliStats {
  if (result.mode === 'daily' && stats.days[result.day] !== undefined) return stats;

  const next: SlovoliStats = {
    ...stats,
    games: stats.games + 1,
    wins: stats.wins + (result.won ? 1 : 0),
    distribution: [...stats.distribution],
    days: { ...stats.days },
  };
  if (result.won) {
    const index = Math.min(5, Math.max(0, result.attempts - 1));
    next.distribution[index] = (next.distribution[index] ?? 0) + 1;
  }
  if (result.mode === 'daily') {
    if (result.won) next.days[result.day] = Math.min(6, Math.max(1, result.attempts));
    next.streak = currentStreak(next.days, today);
    next.bestStreak = Math.max(stats.bestStreak, next.streak);
  }
  if (next.wins > next.games) next.wins = next.games;
  return next;
}

/**
 * Объединяет локальную и облачную статистику. Игры и победы берём по
 * максимуму (а не суммой), чтобы одни и те же раунды не посчитались дважды.
 */
export function mergeStats(local: SlovoliStats, cloud: SlovoliStats): SlovoliStats {
  const days: Record<string, number> = { ...cloud.days };
  for (const [day, attempts] of Object.entries(local.days)) {
    days[day] = Math.max(days[day] ?? 0, attempts);
  }
  const distribution = emptyDistribution().map((zero, index) =>
    Math.max(local.distribution[index] ?? zero, cloud.distribution[index] ?? zero),
  );
  const merged: SlovoliStats = {
    games: Math.max(local.games, cloud.games),
    wins: Math.max(local.wins, cloud.wins),
    streak: Math.max(local.streak, cloud.streak),
    bestStreak: Math.max(local.bestStreak, cloud.bestStreak, currentStreak(days)),
    distribution,
    days,
    owner: local.owner || cloud.owner,
  };
  if (merged.wins > merged.games) merged.wins = merged.games;
  return merged;
}

export async function loadCloudStats(uid: string): Promise<SlovoliStats | null> {
  const db = firebaseDb();
  if (!db) return null;
  const snapshot = await getDoc(doc(db, 'users', uid));
  if (!snapshot.exists()) return null;
  const value = snapshot.data().slovoli;
  return value === undefined ? null : normalizeStats(value);
}

export async function saveCloudStats(uid: string, stats: SlovoliStats): Promise<void> {
  const db = firebaseDb();
  if (!db) return;
  await setDoc(
    doc(db, 'users', uid),
    { slovoli: normalizeStats(stats), updatedAt: Date.now() },
    { merge: true },
  );
}

/** Подписка на статистику в профиле: её видят и другие устройства. */
export function subscribeCloudStats(
  uid: string,
  next: (stats: SlovoliStats | null) => void,
  onError?: () => void,
): Unsubscribe {
  const db = firebaseDb();
  if (!db) {
    next(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => next(snapshot.exists() ? normalizeStats(snapshot.data().slovoli) : null),
    () => onError?.(),
  );
}
