'use client';

import { doc, writeBatch } from 'firebase/firestore';
import { firebaseDb } from './firebase';
import { clearLocalState, readLocalState } from './local-state';
import { mergeProgress } from './userdata';

type TrainerRow = { slug: string; title: string; section: string };

const CHUNK = 400;

/**
 * Переносит гостевые данные в аккаунт: задания — с пересчётом счётчиков,
 * слова — пакетами, затем очищает локальное состояние.
 * Ошибка не очищает локальные данные: они перенесутся при следующем входе.
 */
export async function syncGuestData(uid: string): Promise<boolean> {
  const state = readLocalState();
  const hasData = state.progress.length > 0 || state.words.length > 0;
  // Гостевая цель дня — только браузерная настройка: после входа она
  // уступает цели аккаунта и локальный ключ очищается.
  if (!hasData && state.goal === undefined) return true;

  const db = firebaseDb();
  if (!db) return false;

  if (state.words.length) {
    const response = await fetch('/data/trainer.json');
    if (!response.ok) return false;
    const rows = (await response.json()) as TrainerRow[];
    if (!Array.isArray(rows)) return false;

    const bySlug = new Map(rows.map((row) => [row.slug, row]));
    const words = state.words
      .map((word) => {
        const row = bySlug.get(word.slug);
        return row
          ? {
              slug: word.slug,
              title: row.title,
              section: row.section,
              known: word.known,
              note: word.note,
              addedAt: word.addedAt,
            }
          : null;
      })
      .filter((word): word is NonNullable<typeof word> => word !== null);

    for (let start = 0; start < words.length; start += CHUNK) {
      const batch = writeBatch(db);
      for (const word of words.slice(start, start + CHUNK)) {
        batch.set(
          doc(db, 'users', uid, 'dictionary', word.slug),
          {
            slug: word.slug,
            title: word.title,
            section: word.section,
            ...(word.known ? { known: true } : {}),
            ...(word.note ? { note: word.note } : {}),
            addedAt: word.addedAt,
            updatedAt: Date.now(),
          },
          { merge: true },
        );
      }
      await batch.commit();
    }
  }

  if (state.progress.length) await mergeProgress(uid, state.progress);

  clearLocalState();
  return true;
}
