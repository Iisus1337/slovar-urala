'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { firebaseDb } from './firebase';

/** Материал урока: статья словаря, интерактивное задание или мини-тест. */
export type LessonItemKind = 'article' | 'exercise' | 'quiz';

export type LessonItem = {
  kind: LessonItemKind;
  slug: string;
  title: string;
  /**
   * Адрес материала: /ising/ для статьи, /exercises/ising.html для задания,
   * /test/?quiz=… для мини-теста. Ссылку собирает конструктор, страница урока
   * только открывает её.
   */
  href: string;
};

export type LessonDoc = {
  title: string;
  description?: string;
  items: LessonItem[];
  ownerUid: string;
  ownerEmail: string;
  createdAt: number;
  updatedAt: number;
};

/** Мини-тест: вопросы строятся из карточек тренажёра, тексты не меняются. */
export type QuizDoc = {
  title: string;
  description?: string;
  cardSlugs: string[];
  ownerUid: string;
  ownerEmail: string;
  createdAt: number;
  updatedAt: number;
};

/** Карточка тренажёра в объёме, который нужен мини-тесту. */
export type QuizCard = {
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
};

export type QuizOption = { text: string; correct: boolean };

export type QuizQuestion = {
  slug: string;
  title: string;
  prompt: string;
  options: QuizOption[];
};

export const LESSON_ITEMS_MAX = 60;
export const QUIZ_CARDS_MIN = 2;
export const QUIZ_CARDS_MAX = 50;

const SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/;

export function lessonHref(id: string): string {
  return `/urok/?lesson=${encodeURIComponent(id)}`;
}

export function lessonEditHref(id?: string): string {
  return id ? `/urok/redaktor/?lesson=${encodeURIComponent(id)}` : '/urok/redaktor/?new=1';
}

export function quizHref(id: string): string {
  return `/test/?quiz=${encodeURIComponent(id)}`;
}

export function quizEditHref(id?: string): string {
  return id ? `/test/redaktor/?quiz=${encodeURIComponent(id)}` : '/test/redaktor/?new=1';
}

/** Идентификатор урока или теста — случайный, чтобы ссылка не угадывалась. */
export function newDocId(prefix: 'urok' | 'test'): string {
  const tail =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}-${tail}`;
}

export function lessonErrorText(error: unknown, fallback = 'Не удалось выполнить действие.'): string {
  const code = (error as { code?: string } | null)?.code ?? '';
  if (code.includes('permission-denied')) {
    return 'Менять урок или тест может только преподаватель, который его создал.';
  }
  if (code.includes('unauthenticated')) return 'Сессия истекла — войдите заново.';
  if (code.includes('unavailable')) return 'Нет связи с базой данных. Проверьте интернет.';
  if (code.includes('invalid-argument')) return 'Слишком большой урок: попробуйте меньше материалов.';
  return fallback;
}

export function validateLesson(input: { title: string; items: LessonItem[] }): string | null {
  const title = input.title.trim();
  if (!title) return 'Добавьте название урока.';
  if (title.length > 160) return 'Название урока — не длиннее 160 символов.';
  if (!input.items.length) return 'Добавьте хотя бы один материал: статью, задание или тест.';
  if (input.items.length > LESSON_ITEMS_MAX) {
    return `В уроке не больше ${LESSON_ITEMS_MAX} материалов.`;
  }
  for (const item of input.items) {
    if (!SLUG.test(item.slug)) return `Неверный адрес материала «${item.title}».`;
    if (!item.href.startsWith('/') || item.href.startsWith('//')) {
      return `Неверная ссылка на «${item.title}».`;
    }
  }
  return null;
}

export function validateQuiz(input: { title: string; cardSlugs: string[] }): string | null {
  const title = input.title.trim();
  if (!title) return 'Добавьте название теста.';
  if (title.length > 160) return 'Название теста — не длиннее 160 символов.';
  if (input.cardSlugs.length < QUIZ_CARDS_MIN) {
    return `Выберите хотя бы ${QUIZ_CARDS_MIN} слова — по ним построятся вопросы.`;
  }
  if (input.cardSlugs.length > QUIZ_CARDS_MAX) {
    return `В тесте не больше ${QUIZ_CARDS_MAX} слов.`;
  }
  if (input.cardSlugs.some((slug) => !SLUG.test(slug))) return 'В тесте неверный адрес слова.';
  return null;
}

/* ------------------------------ данные из базы ----------------------------- */

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function toItem(value: unknown): LessonItem | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  const kind = data.kind;
  if (kind !== 'article' && kind !== 'exercise' && kind !== 'quiz') return null;
  const slug = asString(data.slug);
  const href = asString(data.href);
  if (!SLUG.test(slug) || !href.startsWith('/') || href.startsWith('//')) return null;
  return { kind, slug, title: asString(data.title, slug), href };
}

function toLesson(data: Record<string, unknown>): LessonDoc {
  const items = Array.isArray(data.items)
    ? data.items.map(toItem).filter((item): item is LessonItem => item !== null)
    : [];
  return {
    title: asString(data.title, 'Урок'),
    description: asString(data.description) || undefined,
    items,
    ownerUid: asString(data.ownerUid),
    ownerEmail: asString(data.ownerEmail),
    createdAt: asNumber(data.createdAt),
    updatedAt: asNumber(data.updatedAt),
  };
}

function toQuiz(data: Record<string, unknown>): QuizDoc {
  const cardSlugs = Array.isArray(data.cardSlugs)
    ? data.cardSlugs
        .filter((slug): slug is string => typeof slug === 'string' && SLUG.test(slug))
        .slice(0, QUIZ_CARDS_MAX)
    : [];
  return {
    title: asString(data.title, 'Мини-тест'),
    description: asString(data.description) || undefined,
    cardSlugs,
    ownerUid: asString(data.ownerUid),
    ownerEmail: asString(data.ownerEmail),
    createdAt: asNumber(data.createdAt),
    updatedAt: asNumber(data.updatedAt),
  };
}

/* --------------------------------- уроки ---------------------------------- */

export function subscribeLesson(
  id: string,
  next: (lesson: LessonDoc | null) => void,
  error?: () => void,
): Unsubscribe {
  const db = firebaseDb();
  if (!db) {
    next(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'lessons', id),
    (snapshot) => next(snapshot.exists() ? toLesson(snapshot.data()) : null),
    () => error?.(),
  );
}

/** Уроки преподавателя для списка и конструктора. */
export function subscribeMyLessons(
  uid: string,
  next: (items: (LessonDoc & { id: string })[]) => void,
  error?: () => void,
): Unsubscribe {
  const db = firebaseDb();
  if (!db) {
    next([]);
    return () => {};
  }
  return onSnapshot(
    query(collection(db, 'lessons'), where('ownerUid', '==', uid)),
    (snapshot) => {
      const items = snapshot.docs
        .map((item) => ({ id: item.id, ...toLesson(item.data()) }))
        .sort((a, b) => b.updatedAt - a.updatedAt);
      next(items);
    },
    () => error?.(),
  );
}

export async function saveLesson(
  id: string,
  lesson: {
    title: string;
    description?: string;
    items: LessonItem[];
    ownerUid: string;
    ownerEmail: string;
  },
): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  const ref = doc(db, 'lessons', id);
  const snapshot = await getDoc(ref);
  const createdAt = snapshot.exists() ? asNumber(snapshot.data().createdAt) : Date.now();
  await setDoc(ref, {
    title: lesson.title.trim(),
    description: lesson.description?.trim() ?? '',
    items: lesson.items,
    ownerUid: lesson.ownerUid,
    ownerEmail: lesson.ownerEmail,
    createdAt,
    updatedAt: Date.now(),
  });
}

export async function deleteLesson(id: string): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  await deleteDoc(doc(db, 'lessons', id));
}

/* --------------------------------- тесты ---------------------------------- */

export function subscribeQuiz(
  id: string,
  next: (quiz: QuizDoc | null) => void,
  error?: () => void,
): Unsubscribe {
  const db = firebaseDb();
  if (!db) {
    next(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'quizzes', id),
    (snapshot) => next(snapshot.exists() ? toQuiz(snapshot.data()) : null),
    () => error?.(),
  );
}

/** Тесты преподавателя: их можно добавить в урок и открыть для правки. */
export function subscribeMyQuizzes(
  uid: string,
  next: (items: (QuizDoc & { id: string })[]) => void,
  error?: () => void,
): Unsubscribe {
  const db = firebaseDb();
  if (!db) {
    next([]);
    return () => {};
  }
  return onSnapshot(
    query(collection(db, 'quizzes'), where('ownerUid', '==', uid)),
    (snapshot) => {
      const items = snapshot.docs
        .map((item) => ({ id: item.id, ...toQuiz(item.data()) }))
        .sort((a, b) => b.updatedAt - a.updatedAt);
      next(items);
    },
    () => error?.(),
  );
}

export async function saveQuiz(
  id: string,
  quiz: {
    title: string;
    description?: string;
    cardSlugs: string[];
    ownerUid: string;
    ownerEmail: string;
  },
): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  const ref = doc(db, 'quizzes', id);
  const snapshot = await getDoc(ref);
  const createdAt = snapshot.exists() ? asNumber(snapshot.data().createdAt) : Date.now();
  await setDoc(ref, {
    title: quiz.title.trim(),
    description: quiz.description?.trim() ?? '',
    cardSlugs: quiz.cardSlugs,
    ownerUid: quiz.ownerUid,
    ownerEmail: quiz.ownerEmail,
    createdAt,
    updatedAt: Date.now(),
  });
}

export async function deleteQuiz(id: string): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  await deleteDoc(doc(db, 'quizzes', id));
}

/* ------------------------------ вопросы теста ------------------------------ */

/** Устойчивый псевдослучайный порядок: тест выглядит одинаково при каждом открытии. */
function seededShuffle<T>(list: T[], seed: string): T[] {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    hash = Math.imul(hash ^ (hash >>> 13), 2654435761) >>> 0;
    const swap = hash % (index + 1);
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

/**
 * Вопросы мини-теста: показываем слово и просим выбрать начало его статьи.
 * Варианты — дословные первые предложения карточек, ничего не пересказываем.
 */
export function buildQuizQuestions(quiz: QuizDoc, cards: QuizCard[]): QuizQuestion[] {
  const bySlug = new Map(cards.map((card) => [card.slug, card]));
  const selected = quiz.cardSlugs
    .map((slug) => bySlug.get(slug))
    .filter((card): card is QuizCard => Boolean(card));
  const texts = new Map(selected.map((card) => [card.slug, (card.excerpt || card.subtitle).trim()]));

  const questions: QuizQuestion[] = [];
  for (const card of selected) {
    const answer = texts.get(card.slug) ?? '';
    if (!answer) continue;
    const distractors = seededShuffle(
      selected
        .filter((other) => other.slug !== card.slug)
        .map((other) => texts.get(other.slug) ?? '')
        .filter((text) => text.length > 0 && text !== answer)
        .filter((text, index, list) => list.indexOf(text) === index),
      `${quiz.title}:${card.slug}`,
    ).slice(0, 3);
    if (!distractors.length) continue;
    const options = seededShuffle(
      [{ text: answer, correct: true }, ...distractors.map((text) => ({ text, correct: false }))],
      `${card.slug}:${quiz.title}`,
    );
    questions.push({
      slug: card.slug,
      title: card.title,
      prompt: `Выберите начало статьи для слова «${card.title}».`,
      options,
    });
  }
  return questions;
}
