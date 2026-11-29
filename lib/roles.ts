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

export type Role = 'admin' | 'editor';

export type RoleDoc = {
  role: Role;
  email: string;
  name?: string;
  createdAt?: number;
};

export type InviteDoc = {
  email: string;
  role: Role;
  createdAt?: number;
  createdBy?: string;
};

const EMAIL_MESSAGES: Record<string, string> = {
  'permission-denied': 'Недостаточно прав: действие доступно только администратору.',
  'unauthenticated': 'Сессия истекла — войдите заново.',
  'unavailable': 'Нет связи с базой данных. Проверьте интернет.',
};

export function roleErrorText(error: unknown, fallback = 'Не удалось выполнить действие.'): string {
  const code = (error as { code?: string } | null)?.code ?? '';
  const key = Object.keys(EMAIL_MESSAGES).find((item) => code.includes(item));
  return key ? EMAIL_MESSAGES[key] : fallback;
}

/** Текущая роль пользователя — null, если роль не выдана. */
export async function fetchRole(uid: string): Promise<Role | null> {
  const db = firebaseDb();
  if (!db) return null;
  const snapshot = await getDoc(doc(db, 'roles', uid));
  if (!snapshot.exists()) return null;
  const role = snapshot.data().role;
  return role === 'admin' || role === 'editor' ? role : null;
}

/** Все выданные роли — для панели администратора. */
export function subscribeRoles(next: (items: (RoleDoc & { uid: string })[]) => void, error?: () => void): Unsubscribe {
  const db = firebaseDb();
  if (!db) {
    next([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, 'roles'),
    (snapshot) => {
      const items = snapshot.docs.map((item) => ({ uid: item.id, ...(item.data() as RoleDoc) }));
      next(items.sort((a, b) => (a.email || '').localeCompare(b.email || '')));
    },
    () => error?.(),
  );
}

export async function grantRole(uid: string, role: Role, email: string, name?: string): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  await setDoc(doc(db, 'roles', uid), { role, email, name: name ?? '', createdAt: Date.now() });
}

export async function revokeRole(uid: string): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  await deleteDoc(doc(db, 'roles', uid));
}

/** Приглашения: администратор вписывает почту, человек регистрируется и получает роль. */
export function subscribeInvites(next: (items: InviteDoc[]) => void, error?: () => void): Unsubscribe {
  const db = firebaseDb();
  if (!db) {
    next([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, 'invites'),
    (snapshot) => {
      const items = snapshot.docs.map((item) => ({ ...(item.data() as InviteDoc), email: item.id }));
      next(items.sort((a, b) => a.email.localeCompare(b.email)));
    },
    () => error?.(),
  );
}

export async function createInvite(email: string, createdBy: string): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  const key = email.trim().toLowerCase();
  await setDoc(doc(db, 'invites', key), {
    email: key,
    role: 'editor',
    createdAt: Date.now(),
    createdBy,
  });
}

export async function deleteInvite(email: string): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  await deleteDoc(doc(db, 'invites', email.trim().toLowerCase()));
}

/** Какие uid уже проверяли приглашение — чтобы не читать invites при каждом рендере. */
const claimedInvites = new Set<string>();

/**
 * Роль пользователя с учётом приглашения: при первом обращении забирает
 * invites/{email} и превращает его в roles/{uid}. Дальше читает роль заново,
 * поэтому отзыв доступа применяется сразу.
 */
export async function ensureRole(uid: string, email: string | null | undefined): Promise<Role | null> {
  if (email && !claimedInvites.has(uid)) {
    claimedInvites.add(uid);
    try {
      await claimInvite(uid, email);
    } catch {
      /* приглашения нет или правила не пускают — просто читаем роль */
    }
  }
  return fetchRole(uid);
}

/** Забирает приглашение при входе: создаёт роль editor и убирает приглашение. */
export async function claimInvite(uid: string, email: string, name?: string): Promise<Role | null> {
  const db = firebaseDb();
  if (!db) return null;
  const key = email.trim().toLowerCase();
  const inviteRef = doc(db, 'invites', key);
  const invite = await getDoc(inviteRef);
  if (!invite.exists()) return null;
  const role = (invite.data().role as Role) || 'editor';
  await setDoc(doc(db, 'roles', uid), { role, email: key, name: name ?? '', createdAt: Date.now() });
  try {
    await deleteDoc(inviteRef);
  } catch {
    /* приглашение может удалить только админ — не критично */
  }
  return role;
}
