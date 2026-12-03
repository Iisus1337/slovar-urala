'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { firebaseDb } from './firebase';
import { normalizeRole, type Role } from './permissions';

/** Роли, которые выдаёт администратор: ученик — роль по умолчанию. */
export type StaffRole = Exclude<Role, 'student'>;

/** Порядок выбора в панели — от преподавателя к администратору. */
export const STAFF_ROLES: StaffRole[] = ['teacher', 'content_manager', 'admin'];

/** Пользователь и его роль — строка панели администратора. */
export type StaffDoc = { uid: string; email: string; name: string; role: Role };

export type InviteDoc = {
  email: string;
  role: StaffRole;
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

const staffEmail = (uid: string, email: string, name: string, role: Role): StaffDoc => ({
  uid,
  email,
  name,
  role,
});

/** Все пользователи сайта — список читает только администратор. */
export function subscribeStaff(next: (items: StaffDoc[]) => void, error?: () => void): Unsubscribe {
  const db = firebaseDb();
  if (!db) {
    next([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, 'users'),
    (snapshot) => {
      const items: StaffDoc[] = [];
      for (const item of snapshot.docs) {
        const data = item.data();
        const role = normalizeRole(data.role);
        if (!role) continue;
        items.push(
          staffEmail(
            item.id,
            typeof data.email === 'string' ? data.email : '',
            typeof data.name === 'string' ? data.name : '',
            role,
          ),
        );
      }
      next(items);
    },
    () => error?.(),
  );
}

/**
 * Меняет роль пользователя в users/{uid} и убирает старую roles/{uid}.
 * Старый документ ролей читает AccessProvider на переходный период, поэтому
 * без его удаления снятый доступ продолжал бы действовать.
 */
export async function updateUserRole(uid: string, role: Role): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  await updateDoc(doc(db, 'users', uid), { role, updatedAt: Date.now() });
  try {
    await deleteDoc(doc(db, 'roles', uid));
  } catch {
    /* старую роль может удалить только администратор — новая уже выдана */
  }
}

/** Приглашения: администратор вписывает почту, человек входит и получает роль. */
export function subscribeInvites(next: (items: InviteDoc[]) => void, error?: () => void): Unsubscribe {
  const db = firebaseDb();
  if (!db) {
    next([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, 'invites'),
    (snapshot) => {
      const items: InviteDoc[] = [];
      for (const item of snapshot.docs) {
        const role = normalizeRole(item.data().role);
        if (!role || role === 'student') continue;
        items.push({ ...(item.data() as InviteDoc), role, email: item.id });
      }
      next(items.sort((a, b) => a.email.localeCompare(b.email)));
    },
    () => error?.(),
  );
}

export async function createInvite(email: string, role: StaffRole, createdBy: string): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  const key = email.trim().toLowerCase();
  await setDoc(doc(db, 'invites', key), {
    email: key,
    role,
    createdAt: Date.now(),
    createdBy,
  });
}

export async function deleteInvite(email: string): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  await deleteDoc(doc(db, 'invites', email.trim().toLowerCase()));
}

/**
 * Забирает приглашение при входе: выдаёт роль в users/{uid} и убирает
 * приглашение. Правила разрешают сменить роль владельцу только тогда, когда
 * приглашение существует и роль в нём та же.
 */
export async function claimInvite(uid: string, email: string): Promise<StaffRole | null> {
  const db = firebaseDb();
  if (!db) return null;
  const key = email.trim().toLowerCase();
  const inviteRef = doc(db, 'invites', key);
  const invite = await getDoc(inviteRef);
  if (!invite.exists()) return null;
  const role = normalizeRole(invite.data().role);
  if (!role || role === 'student') return null;
  await updateDoc(doc(db, 'users', uid), { role, updatedAt: Date.now() });
  try {
    await deleteDoc(inviteRef);
  } catch {
    /* приглашение может удалить только администратор — роль уже выдана */
  }
  return role;
}
