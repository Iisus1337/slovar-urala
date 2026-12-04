'use client';

import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  runTransaction,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  DAY_MS,
  bumpDay,
  dayKey,
  nextStreak,
  pruneDays,
  readCounters,
  readDays,
} from './activity';
import { firebaseDb } from './firebase';

/** Заметка ученика к статье: users/{uid}/notes/{slug}. */
export type Note = { slug: string; text: string; updatedAt: number };

/** Слово в личном словаре: users/{uid}/dictionary/{slug}. */
export type DictionaryEntry = {
  slug: string;
  title: string;
  section: string;
  folderId?: string;
  known?: boolean;
  note?: string;
  addedAt: number;
  updatedAt: number;
};

export type Folder = { id: string; name: string; createdAt: number };

/** Четыре оценки карточки: снова, трудно, нормально, легко. */
export type ReviewGrade = 'again' | 'hard' | 'good' | 'easy';

/** Карточка интервального повторения: users/{uid}/reviews/{slug}. */
export type ReviewCard = {
  slug: string;
  dueAt: number;
  interval: number;
  ease: number;
  reps: number;
  lapses: number;
  lastGrade?: ReviewGrade;
  lastMistakeAt?: number;
  lastReviewedAt: number;
};

/** Слово с ошибкой: users/{uid}/mistakes/{slug}. */
export type Mistake = {
  slug: string;
  title: string;
  count: number;
  lastAt: number;
  source: 'review' | 'quiz';
};

function userDoc(uid: string, kind: string, id: string) {
  const db = firebaseDb();
  return db ? doc(db, 'users', uid, kind, id) : null;
}

function userCollection(uid: string, kind: string) {
  const db = firebaseDb();
  return db ? collection(db, 'users', uid, kind) : null;
}

/* ------------------------------- прочитано -------------------------------- */

/**
 * Отмечает статью прочитанной: документ read/{slug} и счётчики в профиле.
 * Транзакция не даёт посчитать статью дважды из двух открытых вкладок.
 */
export async function markRead(uid: string, slug: string, section?: string): Promise<void> {
  const db = firebaseDb();
  if (!db) return;
  const userRef = doc(db, 'users', uid);
  const readRef = doc(db, 'users', uid, 'read', slug);

  await runTransaction(db, async (transaction) => {
    const userSnapshot = await transaction.get(userRef);
    const readSnapshot = await transaction.get(readRef);
    if (!userSnapshot.exists() || readSnapshot.exists()) return;

    const now = Date.now();
    const today = dayKey();
    const profile = userSnapshot.data();
    const counters = readCounters(profile.counters);
    const days = readDays(profile.days);

    counters.reads += 1;
    if (section) counters.bySection[section] = (counters.bySection[section] ?? 0) + 1;
    bumpDay(days, today, 'r');

    transaction.set(readRef, { slug, readAt: now });
    transaction.set(
      userRef,
      {
        counters,
        days: pruneDays(days),
        streak: nextStreak(profile.streak, today),
        updatedAt: now,
      },
      { merge: true },
    );
  });
}

/* --------------------------------- заметки -------------------------------- */

export function subscribeNotes(
  uid: string,
  slug: string,
  next: (note: Note | null) => void,
  onError?: () => void,
): Unsubscribe {
  const ref = userDoc(uid, 'notes', slug);
  if (!ref) {
    next(null);
    return () => {};
  }
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        next(null);
        return;
      }
      const data = snapshot.data();
      next({
        slug,
        text: typeof data.text === 'string' ? data.text : '',
        updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
      });
    },
    () => onError?.(),
  );
}

export async function saveNote(uid: string, slug: string, text: string): Promise<void> {
  const ref = userDoc(uid, 'notes', slug);
  if (!ref) throw new Error('Firebase не настроен');
  const value = text.trim();
  if (!value) {
    await deleteDoc(ref);
    return;
  }
  await setDoc(ref, { slug, text: value, updatedAt: Date.now() }, { merge: true });
}

/* ------------------------------- словарь ---------------------------------- */

export function subscribeDictionary(
  uid: string,
  next: (items: DictionaryEntry[]) => void,
  onError?: () => void,
): Unsubscribe {
  const ref = userCollection(uid, 'dictionary');
  if (!ref) {
    next([]);
    return () => {};
  }
  return onSnapshot(
    ref,
    (snapshot) => {
      const items = snapshot.docs.map((item) => {
        const data = item.data();
        return {
          slug: item.id,
          title: typeof data.title === 'string' ? data.title : item.id,
          section: typeof data.section === 'string' ? data.section : '',
          folderId: typeof data.folderId === 'string' ? data.folderId : undefined,
          known: data.known === true,
          note: typeof data.note === 'string' ? data.note : undefined,
          addedAt: typeof data.addedAt === 'number' ? data.addedAt : 0,
          updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
        } satisfies DictionaryEntry;
      });
      next(items.sort((a, b) => b.addedAt - a.addedAt));
    },
    () => onError?.(),
  );
}

export async function isInDictionary(uid: string, slug: string): Promise<boolean> {
  const ref = userDoc(uid, 'dictionary', slug);
  if (!ref) return false;
  const snapshot = await getDoc(ref);
  return snapshot.exists();
}

export async function upsertDictionary(
  uid: string,
  entry: {
    slug: string;
    title: string;
    section: string;
    known?: boolean;
    folderId?: string;
    note?: string;
  },
): Promise<void> {
  const ref = userDoc(uid, 'dictionary', entry.slug);
  if (!ref) throw new Error('Firebase не настроен');
  const snapshot = await getDoc(ref);
  const existing = snapshot.exists() ? snapshot.data() : null;
  const existingNote = typeof existing?.note === 'string' ? existing.note : '';
  const note = entry.note !== undefined ? entry.note.trim().slice(0, 2000) : existingNote;
  const fields: Record<string, unknown> = {
    slug: entry.slug,
    title: entry.title,
    section: entry.section,
    known: entry.known ?? (existing?.known === true),
    folderId: entry.folderId ?? existing?.folderId ?? deleteField(),
    note: note ? note : deleteField(),
    addedAt: typeof existing?.addedAt === 'number' ? existing.addedAt : Date.now(),
    updatedAt: Date.now(),
  };
  if (fields.folderId === undefined) fields.folderId = deleteField();
  await setDoc(ref, fields, { merge: true });
}

export async function deleteDictionary(uid: string, slug: string): Promise<void> {
  const ref = userDoc(uid, 'dictionary', slug);
  if (!ref) return;
  await deleteDoc(ref);
}

export async function setDictionaryFolder(
  uid: string,
  slug: string,
  folderId: string,
): Promise<void> {
  const ref = userDoc(uid, 'dictionary', slug);
  if (!ref) return;
  await updateDoc(ref, {
    folderId: folderId ? folderId : deleteField(),
    updatedAt: Date.now(),
  });
}

export async function setDictionaryKnown(uid: string, slug: string, known: boolean): Promise<void> {
  const ref = userDoc(uid, 'dictionary', slug);
  if (!ref) return;
  await updateDoc(ref, { known, updatedAt: Date.now() });
}

/** Заметка к слову: пустая строка удаляет её, чтобы не хранить пустоту. */
export async function saveWordNote(uid: string, slug: string, note: string): Promise<void> {
  const ref = userDoc(uid, 'dictionary', slug);
  if (!ref) throw new Error('Firebase не настроен');
  const value = note.trim().slice(0, 2000);
  await updateDoc(ref, {
    note: value ? value : deleteField(),
    updatedAt: Date.now(),
  });
}

/* -------------------------------- папки ----------------------------------- */

export function subscribeFolders(
  uid: string,
  next: (items: Folder[]) => void,
  onError?: () => void,
): Unsubscribe {
  const ref = userCollection(uid, 'folders');
  if (!ref) {
    next([]);
    return () => {};
  }
  return onSnapshot(
    ref,
    (snapshot) => {
      next(
        snapshot.docs
          .map((item) => ({
            id: item.id,
            name: typeof item.data().name === 'string' ? item.data().name : 'Папка',
            createdAt: typeof item.data().createdAt === 'number' ? item.data().createdAt : 0,
          }))
          .sort((a, b) => a.createdAt - b.createdAt),
      );
    },
    () => onError?.(),
  );
}

export async function createFolder(uid: string, name: string): Promise<string | null> {
  const ref = userCollection(uid, 'folders');
  if (!ref) return null;
  const created = doc(ref);
  await setDoc(created, { name: name.trim(), createdAt: Date.now() });
  return created.id;
}

export async function renameFolder(
  uid: string,
  folderId: string,
  name: string,
): Promise<void> {
  const ref = userDoc(uid, 'folders', folderId);
  if (!ref) return;
  const value = name.trim().slice(0, 60);
  if (!value) return;
  await updateDoc(ref, { name: value, updatedAt: Date.now() });
}

/** Удаляет папку, а слова из неё оставляет в словаре без папки. */
export async function deleteFolder(uid: string, folderId: string): Promise<void> {
  const folderRef = userDoc(uid, 'folders', folderId);
  if (!folderRef) return;
  await deleteDoc(folderRef);

  const db = firebaseDb();
  if (!db) return;
  const ref = userCollection(uid, 'dictionary');
  if (!ref) return;
  const snapshot = await getDocs(ref);
  const affected = snapshot.docs.filter((item) => item.data().folderId === folderId);
  if (!affected.length) return;

  const batch = writeBatch(db);
  for (const item of affected) {
    batch.update(item.ref, { folderId: deleteField(), updatedAt: Date.now() });
  }
  await batch.commit();
}

/* ------------------------- интервальное повторение ------------------------ */

export function subscribeReviews(
  uid: string,
  next: (items: ReviewCard[]) => void,
  onError?: () => void,
): Unsubscribe {
  const ref = userCollection(uid, 'reviews');
  if (!ref) {
    next([]);
    return () => {};
  }
  return onSnapshot(
    ref,
    (snapshot) => {
      next(
        snapshot.docs.map((item) => {
          const data = item.data();
          return {
            slug: item.id,
            dueAt: typeof data.dueAt === 'number' ? data.dueAt : 0,
            interval: typeof data.interval === 'number' ? data.interval : 0,
            ease: typeof data.ease === 'number' ? data.ease : 2.5,
            reps: typeof data.reps === 'number' ? data.reps : 0,
            lapses: typeof data.lapses === 'number' ? data.lapses : 0,
            lastGrade:
              data.lastGrade === 'again' ||
              data.lastGrade === 'hard' ||
              data.lastGrade === 'good' ||
              data.lastGrade === 'easy'
                ? data.lastGrade
                : undefined,
            lastMistakeAt:
              typeof data.lastMistakeAt === 'number' ? data.lastMistakeAt : undefined,
            lastReviewedAt: typeof data.lastReviewedAt === 'number' ? data.lastReviewedAt : 0,
          } satisfies ReviewCard;
        }),
      );
    },
    () => onError?.(),
  );
}

/** Слова с ошибками — для блока «Ошибки» в тренажёре. */
export function subscribeMistakes(
  uid: string,
  next: (items: Mistake[]) => void,
  onError?: () => void,
): Unsubscribe {
  const ref = userCollection(uid, 'mistakes');
  if (!ref) {
    next([]);
    return () => {};
  }
  return onSnapshot(
    ref,
    (snapshot) => {
      next(
        snapshot.docs
          .map((item) => {
            const data = item.data();
            const source = data.source === 'quiz' ? 'quiz' : 'review';
            return {
              slug: item.id,
              title: typeof data.title === 'string' ? data.title : item.id,
              count: typeof data.count === 'number' ? data.count : 0,
              lastAt: typeof data.lastAt === 'number' ? data.lastAt : 0,
              source,
            } satisfies Mistake;
          })
          .sort((a, b) => b.lastAt - a.lastAt),
      );
    },
    () => onError?.(),
  );
}

/** Неверный ответ в мини-тесте попадает в ошибки, если пользователь вошёл. */
export async function recordQuizMistake(
  uid: string,
  slug: string,
  title: string,
): Promise<void> {
  const db = firebaseDb();
  if (!db) return;
  const userRef = doc(db, 'users', uid);
  const mistakeRef = doc(db, 'users', uid, 'mistakes', slug);

  await runTransaction(db, async (transaction) => {
    const userSnapshot = await transaction.get(userRef);
    const mistakeSnapshot = await transaction.get(mistakeRef);
    if (!userSnapshot.exists()) return;
    const now = Date.now();
    const cleanTitle = title.trim().slice(0, 160);

    transaction.set(
      mistakeRef,
      {
        slug,
        ...(cleanTitle ? { title: cleanTitle } : {}),
        source: 'quiz',
        count: increment(1),
        lastAt: now,
      },
      { merge: true },
    );

    if (mistakeSnapshot.exists()) return;
    const counters = readCounters(userSnapshot.data().counters);
    counters.mistakes += 1;
    transaction.set(userRef, { counters, updatedAt: now }, { merge: true });
  });
}

/**
 * Оценка карточки по четырём кнопкам. «Снова» и «Трудно» добавляют слово
 * в ошибки, «Нормально» и «Легко» убирают его оттуда.
 */
export async function gradeReview(
  uid: string,
  slug: string,
  grade: ReviewGrade,
  title = '',
): Promise<void> {
  const db = firebaseDb();
  if (!db) return;
  const userRef = doc(db, 'users', uid);
  const ref = doc(db, 'users', uid, 'reviews', slug);
  const mistakeRef = doc(db, 'users', uid, 'mistakes', slug);

  await runTransaction(db, async (transaction) => {
    const userSnapshot = await transaction.get(userRef);
    const snapshot = await transaction.get(ref);
    const mistakeSnapshot = await transaction.get(mistakeRef);
    const now = Date.now();
    const data = snapshot.exists() ? snapshot.data() : null;
    let interval = typeof data?.interval === 'number' ? data.interval : 0;
    let ease = typeof data?.ease === 'number' ? data.ease : 2.5;
    let reps = typeof data?.reps === 'number' ? data.reps : 0;
    let lapses = typeof data?.lapses === 'number' ? data.lapses : 0;
    let dueAt: number;
    const missed = grade === 'again' || grade === 'hard';

    if (grade === 'again') {
      interval = 0;
      reps = 0;
      ease = Math.max(1.3, ease - 0.2);
      dueAt = now + 10 * 60 * 1000;
    } else if (grade === 'hard') {
      reps += 1;
      interval = Math.max(1, Math.round((interval || 1) * 1.2));
      ease = Math.max(1.3, ease - 0.15);
      dueAt = now + interval * DAY_MS;
    } else if (grade === 'easy') {
      reps += 1;
      interval = reps === 1 ? 4 : Math.max(4, Math.round(interval * ease * 1.3));
      ease = Math.min(2.8, ease + 0.15);
      dueAt = now + interval * DAY_MS;
    } else {
      reps += 1;
      interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.max(1, Math.round(interval * ease));
      ease = Math.min(2.8, ease + 0.05);
      dueAt = now + interval * DAY_MS;
    }
    if (missed) lapses += 1;

    transaction.set(
      ref,
      {
        slug,
        dueAt,
        interval,
        ease,
        reps,
        lapses,
        lastGrade: grade,
        ...(missed ? { lastMistakeAt: now } : {}),
        lastReviewedAt: now,
      },
      { merge: true },
    );

    const cleanTitle = title.trim().slice(0, 160);
    if (missed) {
      transaction.set(
        mistakeRef,
        {
          slug,
          ...(cleanTitle ? { title: cleanTitle } : {}),
          source: 'review',
          count: increment(1),
          lastAt: now,
        },
        { merge: true },
      );
    } else if (mistakeSnapshot.exists()) {
      transaction.delete(mistakeRef);
    }

    if (!userSnapshot.exists()) return;
    const profile = userSnapshot.data();
    const counters = readCounters(profile.counters);
    const days = readDays(profile.days);
    const today = dayKey();

    if (!snapshot.exists()) counters.reviews += 1;
    if (missed && !mistakeSnapshot.exists()) counters.mistakes += 1;
    if (!missed && mistakeSnapshot.exists()) {
      counters.mistakes = Math.max(0, counters.mistakes - 1);
    }
    bumpDay(days, today, 'v');
    transaction.set(
      userRef,
      {
        counters,
        days: pruneDays(days),
        streak: nextStreak(profile.streak, today),
        updatedAt: now,
      },
      { merge: true },
    );
  });
}

export async function resetReviews(uid: string): Promise<void> {
  const ref = userCollection(uid, 'reviews');
  if (!ref) return;
  const snapshot = await getDocs(ref);
  await Promise.all(snapshot.docs.map((item) => deleteDoc(item.ref)));
}

/* ------------------------------- сообщения -------------------------------- */

export async function submitReport(input: {
  uid: string;
  email: string;
  slug: string;
  title: string;
  text: string;
}): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  await addDoc(collection(db, 'reports'), {
    uid: input.uid,
    email: input.email,
    slug: input.slug,
    title: input.title,
    text: input.text.trim().slice(0, 2000),
    status: 'new',
    createdAt: Date.now(),
  });
}
