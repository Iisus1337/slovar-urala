'use client';

import { doc, onSnapshot, runTransaction, updateDoc, type Unsubscribe } from 'firebase/firestore';
import { firebaseDb } from './firebase';
import {
  clampGoal,
  count,
  DEFAULT_DAILY_GOAL,
  readCounters,
  readDays,
  type ActivityCounters,
  type ActivityDays,
} from './activity';
import { normalizeRole, type Role } from './permissions';

/** Профиль пользователя: документ users/{uid}. */
export type UserProfile = {
  role: Role;
  email: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  streak: { current: number; best: number; lastDay: string };
  counters: ActivityCounters;
  days: ActivityDays;
  countersVersion: number;
  /** Цель дня: сколько действий сделать за день. */
  goal: number;
};

export function profileFromData(data: Record<string, unknown> | null | undefined): UserProfile | null {
  if (!data) return null;
  const streak = data.streak as { current?: number; best?: number; lastDay?: string } | undefined;
  return {
    role: normalizeRole(data.role) ?? 'student',
    email: typeof data.email === 'string' ? data.email : '',
    name: typeof data.name === 'string' ? data.name : '',
    createdAt: typeof data.createdAt === 'number' ? data.createdAt : 0,
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
    streak: {
      current: typeof streak?.current === 'number' ? streak.current : 0,
      best: typeof streak?.best === 'number' ? streak.best : 0,
      lastDay: typeof streak?.lastDay === 'string' ? streak.lastDay : '',
    },
    counters: readCounters(data.counters),
    days: readDays(data.days),
    countersVersion: count(data.countersVersion),
    goal: data.goal === undefined ? DEFAULT_DAILY_GOAL : clampGoal(data.goal),
  };
}

/** Цель дня хранится в профиле; остальные поля не трогаем. */
export async function saveGoal(uid: string, goal: number): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  await updateDoc(doc(db, 'users', uid), {
    goal: clampGoal(goal),
    updatedAt: Date.now(),
  });
}

/** Подписка на собственный профиль: роль меняется в панели администратора. */
export function subscribeProfile(
  uid: string,
  next: (profile: UserProfile | null) => void,
  onError?: () => void,
): Unsubscribe {
  const db = firebaseDb();
  if (!db) {
    next(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => next(profileFromData(snapshot.data())),
    () => onError?.(),
  );
}

/**
 * Создаёт профиль ученика при первом входе, если его ещё нет.
 * Транзакция не перезаписывает существующий документ: роль, выданная
 * администратором, не должна превратиться обратно в student.
 */
export async function ensureProfile(user: {
  uid: string;
  email: string | null;
  displayName: string | null;
}): Promise<void> {
  const db = firebaseDb();
  const email = user.email;
  if (!db || !email) return;

  const ref = doc(db, 'users', user.uid);
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref);
    if (snapshot.exists()) return;

    const now = Date.now();
    const name = user.displayName?.trim() ?? '';
    transaction.set(ref, {
      role: 'student',
      email,
      emailLower: email.toLowerCase(),
      name,
      nameLower: name.toLowerCase(),
      createdAt: now,
      updatedAt: now,
    });
  });
}
