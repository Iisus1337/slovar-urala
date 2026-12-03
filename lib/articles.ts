'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { firebaseDb } from './firebase';

export type ArticlePhoto = { src: string; alt?: string };

export type ArticleMap = { lat: string; lng: string; title?: string };

export type ArticleStatus = 'draft' | 'published';

/** Статья, созданная или изменённая в конструкторе. */
export type ArticleDoc = {
  slug: string;
  title: string;
  subtitle?: string;
  section: string;
  photo?: ArticlePhoto;
  video?: string;
  map?: ArticleMap;
  audio?: string;
  body: string;
  bodyHtml: string;
  updatedAt: number;
  updatedBy?: string;
  isNew?: boolean;
  /** Черновик видит только редакция; у старых статей поля нет. */
  status?: ArticleStatus;
};

/** Ссылка на озвучку: Dropbox отдаёт файл только по ссылке с dl=1. */
export function normalizeAudioUrl(value: string | undefined): string {
  const url = (value ?? '').trim();
  if (!url) return '';
  if (!/^https?:\/\/([a-z0-9-]+\.)?dropbox\.com\//i.test(url)) return url;
  if (/[?&]dl=1\b/.test(url)) return url;
  if (/[?&]dl=0\b/.test(url)) return url.replace(/([?&])dl=0\b/, '$1dl=1');
  return `${url}${url.includes('?') ? '&' : '?'}dl=1`;
}

/** Слаг для адреса статьи: новые живут в /statya/, существующие — по своему адресу. */
export function articleHref(slug: string, isNew?: boolean): string {
  return isNew ? `/statya/?slug=${encodeURIComponent(slug)}` : `/${slug}/`;
}

/** Статья без статуса — старая, она уже опубликована. */
export function articleStatus(article: { status?: string } | null | undefined): ArticleStatus {
  return article?.status === 'draft' ? 'draft' : 'published';
}

const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
  х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

/** Латиница для адреса статьи: «Малахит» → «malahit». */
export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split('')
    .map((char) => (TRANSLIT[char] !== undefined ? TRANSLIT[char] : char))
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export async function fetchArticle(slug: string): Promise<ArticleDoc | null> {
  const db = firebaseDb();
  if (!db) return null;
  const snapshot = await getDoc(doc(db, 'articles', slug));
  return snapshot.exists() ? (snapshot.data() as ArticleDoc) : null;
}

/** Firestore не принимает undefined: пустые поля (фото, видео, карта) убираем. */
function withoutUndefined<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => withoutUndefined(item)) as unknown as T;
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (item === undefined) continue;
      result[key] = withoutUndefined(item);
    }
    return result as T;
  }
  return value;
}

export async function saveArticle(article: ArticleDoc): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  await setDoc(doc(db, 'articles', article.slug), withoutUndefined(article));
}

export async function deleteArticle(slug: string): Promise<void> {
  const db = firebaseDb();
  if (!db) throw new Error('Firebase не настроен');
  await deleteDoc(doc(db, 'articles', slug));
}

/** Одноразовая выборка статей конструктора — дешевле подписки для списков. */
export async function listArticlesOnce(): Promise<ArticleDoc[]> {
  const db = firebaseDb();
  if (!db) return [];
  const snapshot = await getDocs(collection(db, 'articles'));
  return snapshot.docs.map((item) => item.data() as ArticleDoc);
}

/**
 * Опубликованные статьи — для разделов, поиска и конструктора уроков:
 * черновики не должны появляться на сайте и в списках выбора.
 */
export async function listPublishedArticlesOnce(): Promise<ArticleDoc[]> {
  const db = firebaseDb();
  if (!db) return [];
  const snapshot = await getDocs(
    query(collection(db, 'articles'), where('status', '==', 'published')),
  );
  return snapshot.docs.map((item) => item.data() as ArticleDoc);
}

/** Все статьи конструктора: нужны и списку раздела, и поиску, и редакции. */
export function subscribeArticles(next: (items: ArticleDoc[]) => void, error?: () => void): Unsubscribe {
  const db = firebaseDb();
  if (!db) {
    next([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, 'articles'),
    (snapshot) => {
      const items = snapshot.docs.map((item) => item.data() as ArticleDoc);
      next(items.sort((a, b) => a.title.localeCompare(b.title, 'ru')));
    },
    () => error?.(),
  );
}

/** Подписка только на опубликованные статьи — для публичных списков. */
export function subscribePublishedArticles(
  next: (items: ArticleDoc[]) => void,
  error?: () => void,
): Unsubscribe {
  const db = firebaseDb();
  if (!db) {
    next([]);
    return () => {};
  }
  return onSnapshot(
    query(collection(db, 'articles'), where('status', '==', 'published')),
    (snapshot) => {
      const items = snapshot.docs.map((item) => item.data() as ArticleDoc);
      next(items.sort((a, b) => a.title.localeCompare(b.title, 'ru')));
    },
    () => error?.(),
  );
}

export function articleErrorText(error: unknown, fallback: string): string {
  const code = (error as { code?: string } | null)?.code ?? '';
  if (code.includes('permission-denied')) {
    return 'Нет прав на изменение или удаление: проверьте, что вы вошли как контент-менеджер и правила Firestore опубликованы.';
  }
  if (code.includes('unauthenticated')) return 'Сессия истекла — войдите заново.';
  if (code.includes('unavailable')) return 'Нет связи с базой данных. Проверьте интернет.';
  if (code.includes('invalid-argument')) return 'Слишком большой текст или фото: попробуйте уменьшить материал.';
  return fallback;
}
