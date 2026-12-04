/**
 * Активность ученика: дни для heatmap, счётчики для дашборда и streak.
 * Всё это хранится в users/{uid}, чтобы кабинет читал один документ,
 * а не сотни документов подколлекций.
 */

export const DAY_MS = 24 * 60 * 60 * 1000;

/** Цель дня по умолчанию — действий (чтение, задание, повторение). */
export const DEFAULT_DAILY_GOAL = 10;
export const DAILY_GOALS = [5, 10, 20, 30] as const;

export function clampGoal(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_DAILY_GOAL;
  return Math.min(100, Math.max(1, Math.round(value)));
}

/** Сколько дней истории храним в профиле. */
export const KEEP_DAYS = 120;

export type ActivityCounters = {
  reads: number;
  exercises: number;
  reviews: number;
  mistakes: number;
  bySection: Record<string, number>;
  byGroup: Record<string, number>;
};

/** r — прочитано статей, e — выполнено заданий, v — повторений. */
export type ActivityDay = { r?: number; e?: number; v?: number };
export type ActivityDays = Record<string, ActivityDay>;

export function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

/** Локальная дата YYYY-MM-DD: «сегодня» по часовому поясу ученика. */
export function dayKey(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Дата со сдвигом в днях; полдень защищает от края перевода часов. */
export function dayKeyOffset(offset: number): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return dayKey(date);
}

function numberMap(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object') return {};
  const result: Record<string, number> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    result[key] = count(item);
  }
  return result;
}

export function readCounters(value: unknown): ActivityCounters {
  const data = (value ?? {}) as Record<string, unknown>;
  return {
    reads: count(data.reads),
    exercises: count(data.exercises),
    reviews: count(data.reviews),
    mistakes: count(data.mistakes),
    bySection: numberMap(data.bySection),
    byGroup: numberMap(data.byGroup),
  };
}

export function readDays(value: unknown): ActivityDays {
  if (!value || typeof value !== 'object') return {};
  const result: ActivityDays = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !item || typeof item !== 'object') continue;
    const day = item as Record<string, unknown>;
    result[key] = { r: count(day.r), e: count(day.e), v: count(day.v) };
  }
  return result;
}

/** Оставляет последние KEEP_DAYS дней — профиль не растёт бесконечно. */
export function pruneDays(days: ActivityDays, keep = KEEP_DAYS): ActivityDays {
  const oldest = dayKeyOffset(-keep + 1);
  const result: ActivityDays = {};
  for (const [key, day] of Object.entries(days)) {
    if (key >= oldest) result[key] = day;
  }
  return result;
}

export function bumpDay(days: ActivityDays, today: string, field: 'r' | 'e' | 'v'): void {
  const day = days[today] ?? {};
  days[today] = { ...day, [field]: (day[field] ?? 0) + 1 };
}

/** Одна серия за календарный день: вчерашняя серия продолжается, разрыв — сброс. */
export function nextStreak(
  value: unknown,
  today: string,
): { current: number; best: number; lastDay: string } {
  const data = (value ?? {}) as Record<string, unknown>;
  const current = count(data.current);
  const best = count(data.best);
  const lastDay = typeof data.lastDay === 'string' ? data.lastDay : '';

  if (lastDay === today) return { current, best: Math.max(best, current), lastDay: today };
  const next = lastDay === dayKeyOffset(-1) ? current + 1 : 1;
  return { current: next, best: Math.max(best, next), lastDay: today };
}

/** Группа задания по ссылке: счётчики и дашборд используют один и тот же slug. */
export function groupSlug(groupHref: string): string {
  if (groupHref.includes('grammatica')) return 'grammatica';
  if (groupHref.includes('leksika')) return 'leksika';
  if (groupHref.includes('uroki')) return 'lessons';
  return groupHref.replace(/^\/+|\/+$/g, '');
}

export function totalDay(day: ActivityDay | undefined): number {
  return (day?.r ?? 0) + (day?.e ?? 0) + (day?.v ?? 0);
}
