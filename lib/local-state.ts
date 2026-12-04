'use client';

import { clampGoal } from './activity';
import type { ProgressItem } from './userdata';

/** Слово гостя: словарь, «знаю» и заметка живут вместе, как у ученика. */
export type LocalWord = { slug: string; known: boolean; addedAt: number; note?: string };

export type LocalState = {
  version: 3;
  progress: ProgressItem[];
  words: LocalWord[];
  /** Цель дня гостя; синхронизируется только локально. */
  goal?: number;
};

const KEY = 'slovar-urala:local:v2';
const PROGRESS_V1 = 'slovar-urala:progress:v1';
const TRAINER_V1 = 'slovar-urala:trainer:v1';

const empty = (): LocalState => ({ version: 3, progress: [], words: [] });

function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item.length > 0)
    : [];
}

function readProgressV1(): ProgressItem[] {
  try {
    const raw = window.localStorage.getItem(PROGRESS_V1);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ProgressItem =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as ProgressItem).slug === 'string' &&
          typeof (item as ProgressItem).title === 'string',
      )
      .slice(0, 500);
  } catch {
    return [];
  }
}

function readWordsV1(): LocalWord[] {
  try {
    const raw = window.localStorage.getItem(TRAINER_V1);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { known?: unknown; saved?: unknown };
    const known = stringList(parsed.known);
    const saved = stringList(parsed.saved);
    const now = Date.now();
    return [...new Set([...known, ...saved])].map((slug) => ({
      slug,
      known: known.includes(slug),
      addedAt: now,
    }));
  } catch {
    return [];
  }
}

function sanitize(value: Partial<LocalState>): LocalState {
  const progress = Array.isArray(value.progress)
    ? value.progress.filter(
        (item): item is ProgressItem =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.slug === 'string' &&
          typeof item.title === 'string',
      )
    : [];
  const words = Array.isArray(value.words)
    ? value.words
        .filter(
          (item): item is LocalWord =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.slug === 'string',
        )
        .map((item) => ({
          slug: item.slug,
          known: item.known === true,
          addedAt: typeof item.addedAt === 'number' ? item.addedAt : 0,
          ...(typeof item.note === 'string' && item.note.trim()
            ? { note: item.note.trim().slice(0, 2000) }
            : {}),
        }))
    : [];
  return {
    version: 3,
    progress: progress.slice(0, 500),
    words,
    ...(value.goal === undefined ? {} : { goal: clampGoal(value.goal) }),
  };
}

/** Читает локальное состояние; старые ключи один раз переносит в новую схему. */
export function readLocalState(): LocalState {
  if (typeof window === 'undefined') return empty();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return sanitize(JSON.parse(raw) as Partial<LocalState>);

    const migrated: LocalState = {
      version: 3,
      progress: readProgressV1(),
      words: readWordsV1(),
    };
    if (migrated.progress.length || migrated.words.length) {
      writeLocalState(migrated);
      window.localStorage.removeItem(PROGRESS_V1);
      window.localStorage.removeItem(TRAINER_V1);
    }
    return migrated;
  } catch {
    return empty();
  }
}

export function writeLocalState(state: LocalState): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearLocalState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(KEY);
    window.localStorage.removeItem(PROGRESS_V1);
    window.localStorage.removeItem(TRAINER_V1);
  } catch {
    /* приватный режим — просто нет локальных данных */
  }
}

export function readGuestProgress(): ProgressItem[] {
  return readLocalState().progress;
}

export function writeGuestProgress(items: ProgressItem[]): void {
  const state = readLocalState();
  if (!writeLocalState({ ...state, progress: items.slice(0, 500) })) return;
}

export function readGuestWords(): LocalWord[] {
  return readLocalState().words;
}

export function writeGuestWords(words: LocalWord[]): boolean {
  const state = readLocalState();
  return writeLocalState({ ...state, words });
}

/** Цель дня гостя хранится вместе с прогрессом и словарём. */
export function writeGuestGoal(goal: number): boolean {
  const state = readLocalState();
  return writeLocalState({ ...state, goal: clampGoal(goal) });
}
