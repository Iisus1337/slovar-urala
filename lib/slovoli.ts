/**
 * Чистая логика игры «Уральское Словоли»: без DOM и без React, чтобы её
 * можно было проверить отдельно от интерфейса.
 *
 * Слова берутся из словаря (public/data/slovoli.json, его готовит
 * scripts/build-slovoli-words.mjs), отметка ударения снимается только
 * акутом и грависом — «Й» и «Ё» остаются своими буквами.
 */

export type SlovoliWord = {
  word: string;
  /** Заголовочное слово со знаками ударения — как в статье. */
  stressed: string;
  letters: string[];
  slug: string;
  section: string;
  sectionTitle: string;
  gloss: string;
};

/** Результат проверки буквы: на месте, есть в слове или её нет. */
export type LetterState = 'correct' | 'present' | 'absent';

export type RoundState = {
  word: SlovoliWord;
  guesses: string[];
};

export const MAX_ROWS = 6;
export const TIME_ZONE = 'Asia/Yekaterinburg';
/** Первый день игры: номер слова дня считается от этой даты. */
export const DAY_ONE = '2026-12-04';

/** Экранная клавиатура: 34 клавиши, «Ё» отдельная — как в словаре. */
export const KEY_ROWS = [
  ['Й', 'Ц', 'У', 'К', 'Е', 'Н', 'Г', 'Ш', 'Щ', 'З', 'Х', 'Ъ'],
  ['Ф', 'Ы', 'В', 'А', 'П', 'Р', 'О', 'Л', 'Д', 'Ж', 'Э'],
  ['Я', 'Ч', 'С', 'М', 'И', 'Т', 'Ь', 'Б', 'Ю', 'Ё'],
];

/** Буква на клавиатуре: кириллица, «Ё» отдельно от «Е». */
export function isLetter(value: string): boolean {
  return /^[А-ЯЁ]$/.test(value);
}

const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Календарный день по Екатеринбургу: у всех игроков один и тот же. */
export function dayKey(date: Date = new Date()): string {
  return dayFormatter.format(date);
}

function utcDay(day: string): number {
  const [year, month, date] = day.split('-').map((part) => Number(part));
  return Date.UTC(year, month - 1, date);
}

/** Номер игрового дня: от DAY_ONE, первый день — 1. */
export function dayNumber(day: string): number {
  return Math.round((utcDay(day) - utcDay(DAY_ONE)) / 86_400_000) + 1;
}

export function previousDay(day: string): string {
  return new Date(utcDay(day) - 86_400_000).toISOString().slice(0, 10);
}

/** Перемешивание с семенем: одинаковый день даёт одинаковое слово. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function seedOf(text: string): number {
  let hash = 2_166_136_261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return hash >>> 0;
}

function shuffled<T>(items: T[], seed: string): T[] {
  const random = mulberry32(seedOf(seed));
  const list = [...items];
  for (let index = list.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [list[index], list[swap]] = [list[swap], list[index]];
  }
  return list;
}

function orderedPool(pool: SlovoliWord[]): SlovoliWord[] {
  return [...pool].sort(
    (a, b) => a.word.localeCompare(b.word, 'ru') || a.slug.localeCompare(b.slug),
  );
}

/**
 * Слово дня: детерминированная перестановка пула, чтобы слова не
 * повторялись, пока не закончится весь список.
 */
export function dailyWord(
  pool: SlovoliWord[],
  day: string = dayKey(),
): { word: SlovoliWord; number: number } | null {
  if (!pool.length) return null;
  const list = orderedPool(pool);
  const position = Math.max(0, dayNumber(day) - 1);
  const cycle = Math.floor(position / list.length);
  const cyclePool = shuffled(list, `slovoli:${cycle}`);
  return { word: cyclePool[position % list.length], number: position + 1 };
}

/** Случайное слово для свободной игры: не повторяет предыдущее. */
export function randomWord(pool: SlovoliWord[], avoid?: string): SlovoliWord | null {
  if (!pool.length) return null;
  const list = pool.length > 1 && avoid ? pool.filter((item) => item.word !== avoid) : pool;
  return list[Math.floor(Math.random() * list.length)] ?? pool[0];
}

/** Проверка введённого слова по пулу словаря. */
export function isDictionaryWord(pool: SlovoliWord[], guess: string): boolean {
  return pool.some((item) => item.word === guess);
}

/**
 * Классические правила Wordle для повторяющихся букв: сначала отмечаем
 * точные совпадения и вычитаем их из ответа, затем ищем оставшиеся буквы.
 */
export function scoreGuess(guess: string, answer: string): LetterState[] {
  const guessLetters = [...guess];
  const answerLetters = [...answer];
  const result: LetterState[] = guessLetters.map(() => 'absent');
  const rest = new Map<string, number>();

  for (let index = 0; index < answerLetters.length; index += 1) {
    if (guessLetters[index] === answerLetters[index]) {
      result[index] = 'correct';
    } else {
      rest.set(answerLetters[index], (rest.get(answerLetters[index]) ?? 0) + 1);
    }
  }

  for (let index = 0; index < guessLetters.length; index += 1) {
    if (result[index] === 'correct') continue;
    const left = rest.get(guessLetters[index]) ?? 0;
    if (left > 0) {
      result[index] = 'present';
      rest.set(guessLetters[index], left - 1);
    }
  }

  return result;
}

/** Подсветка клавиатуры: «на месте» сильнее «есть в слове», та сильнее «нет». */
export function keyboardState(guesses: string[], answer: string): Record<string, LetterState> {
  const rank: Record<LetterState, number> = { absent: 0, present: 1, correct: 2 };
  const state: Record<string, LetterState> = {};
  for (const guess of guesses) {
    scoreGuess(guess, answer).forEach((letterState, index) => {
      const letter = [...guess][index];
      if (!letter) return;
      const current = state[letter];
      if (!current || rank[letterState] > rank[current]) state[letter] = letterState;
    });
  }
  return state;
}

export function isSolved(guesses: string[], answer: string): boolean {
  return guesses.includes(answer);
}

export function isLost(guesses: string[], answer: string): boolean {
  return !isSolved(guesses, answer) && guesses.length >= MAX_ROWS;
}

const EMOJI: Record<LetterState, string> = {
  correct: '🟩',
  present: '🟨',
  absent: '⬜',
};

/** Компактная сетка эмодзи для кнопки «Поделиться». */
export function shareText(input: {
  guesses: string[];
  answer: string;
  number?: number;
  mode: 'daily' | 'free';
}): string {
  const won = isSolved(input.guesses, input.answer);
  const title = input.number ? `Уральское Словоли #${input.number}` : 'Уральское Словоли';
  const score = won ? `${input.guesses.length}/6` : 'X/6';
  const grid = input.guesses
    .map((guess) => scoreGuess(guess, input.answer).map((state) => EMOJI[state]).join(''))
    .join('\n');
  return `${title} — ${score}${input.mode === 'free' ? ' (свободная игра)' : ''}\n${grid}\nhttps://slovar-urala.ru/slovoli/`;
}

/** Распределение побед по попыткам: массив из шести счётчиков. */
export function emptyDistribution(): number[] {
  return [0, 0, 0, 0, 0, 0];
}

export function winRate(games: number, wins: number): number {
  return games > 0 ? Math.round((wins / games) * 100) : 0;
}
