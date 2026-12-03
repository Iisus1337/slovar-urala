'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { firebaseDb } from './firebase';

export type FavoriteItem = {
  slug: string;
  title: string;
  section?: string;
  sectionHref?: string;
  addedAt: number;
};

export type ProgressItem = {
  slug: string;
  title: string;
  group: string;
  groupHref: string;
  completedAt: number;
};

type Kind = 'favorites' | 'progress';

function userCollection(uid: string, kind: Kind) {
  const db = firebaseDb();
  if (!db) return null;
  return collection(db, 'users', uid, kind);
}

function userDoc(uid: string, kind: Kind, slug: string) {
  const db = firebaseDb();
  if (!db) return null;
  return doc(db, 'users', uid, kind, slug);
}

/** Firestore отклоняет документы с undefined — выкидываем пустые поля. */
function definedFields(data: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined && value !== null) result[key] = value;
  }
  return result;
}

/** Человеческое объяснение ошибок записи вместо общего «попробуйте ещё раз». */
export function describeDataError(error: unknown, fallback: string): string {
  const code = (error as { code?: string } | null)?.code ?? '';
  if (code.includes('permission-denied')) {
    return 'База данных отклонила запрос. Проверьте, что в Firestore опубликованы правила из firebase/firestore.rules.';
  }
  if (code.includes('unauthenticated')) {
    return 'Сессия истекла — войдите в аккаунт заново.';
  }
  if (code.includes('unavailable') || code.includes('network') || code.includes('timeout')) {
    return 'Нет связи с базой данных. Проверьте интернет и попробуйте снова.';
  }
  if (code.includes('failed-precondition') || code.includes('not-found')) {
    return 'В проекте Firebase не создана база Firestore (Database).';
  }
  return fallback;
}

/** Подписка на избранные статьи пользователя. */
export function subscribeFavorites(
  uid: string,
  next: (items: FavoriteItem[]) => void,
  error?: (message: string) => void,
): Unsubscribe {
  const ref = userCollection(uid, 'favorites');
  if (!ref) {
    next([]);
    return () => {};
  }
  return onSnapshot(
    ref,
    (snapshot) => {
      const items = snapshot.docs.map((item) => item.data() as FavoriteItem);
      next(items.sort((a, b) => b.addedAt - a.addedAt));
    },
    (snapshotError) => error?.(describeDataError(snapshotError, 'Не удалось загрузить избранное.')),
  );
}

/** Подписка на пройденные задания пользователя. */
export function subscribeProgress(
  uid: string,
  next: (items: ProgressItem[]) => void,
  error?: (message: string) => void,
): Unsubscribe {
  const ref = userCollection(uid, 'progress');
  if (!ref) {
    next([]);
    return () => {};
  }
  return onSnapshot(
    ref,
    (snapshot) => {
      const items = snapshot.docs.map((item) => item.data() as ProgressItem);
      next(items.sort((a, b) => b.completedAt - a.completedAt));
    },
    (snapshotError) => error?.(describeDataError(snapshotError, 'Не удалось загрузить пройденные задания.')),
  );
}

export async function isFavorite(uid: string, slug: string): Promise<boolean> {
  const ref = userDoc(uid, 'favorites', slug);
  if (!ref) return false;
  const snapshot = await getDoc(ref);
  return snapshot.exists();
}

export async function toggleFavorite(uid: string, item: Omit<FavoriteItem, 'addedAt'>): Promise<boolean> {
  const ref = userDoc(uid, 'favorites', item.slug);
  if (!ref) throw new Error('Firebase не настроен');
  const snapshot = await getDoc(ref);
  if (snapshot.exists()) {
    await deleteDoc(ref);
    return false;
  }
  await setDoc(ref, { ...definedFields({ ...item }), addedAt: Date.now() });
  return true;
}

/** Переносит локальный прогресс гостя в облако после входа. */
export async function mergeProgress(uid: string, items: ProgressItem[]): Promise<void> {
  if (!items.length) return;
  await Promise.all(
    items.map((item) =>
      setDoc(doc(firebaseDb()!, 'users', uid, 'progress', item.slug), definedFields(item), {
        merge: true,
      }),
    ),
  );
}

export async function isCompleted(uid: string, slug: string): Promise<boolean> {
  const ref = userDoc(uid, 'progress', slug);
  if (!ref) return false;
  const snapshot = await getDoc(ref);
  return snapshot.exists();
}

export async function toggleCompleted(uid: string, item: Omit<ProgressItem, 'completedAt'>): Promise<boolean> {
  const ref = userDoc(uid, 'progress', item.slug);
  if (!ref) throw new Error('Firebase не настроен');
  const snapshot = await getDoc(ref);
  if (snapshot.exists()) {
    await deleteDoc(ref);
    return false;
  }
  await setDoc(ref, { ...definedFields({ ...item }), completedAt: Date.now() });
  return true;
}
