/** Достижения считаются из уже сохранённого прогресса — без отдельной коллекции. */

export type AchievementMetric = 'reads' | 'exercises' | 'reviews' | 'words' | 'streak';

export type AchievementStats = Record<AchievementMetric, number>;

export type AchievementRule = {
  id: string;
  group: string;
  title: string;
  description: string;
  target: number;
  metric: AchievementMetric;
};

export type Achievement = AchievementRule & {
  value: number;
  earned: boolean;
  percent: number;
};

/** Порядок групп в сетке достижений. */
export const ACHIEVEMENT_GROUPS = [
  'Чтение',
  'Задания',
  'Повторения',
  'Слова',
  'Серия',
] as const;

export const ACHIEVEMENT_RULES: AchievementRule[] = [
  {
    id: 'read-1',
    group: 'Чтение',
    title: 'Первый шаг',
    description: 'Прочитать первую статью словаря.',
    target: 1,
    metric: 'reads',
  },
  {
    id: 'read-10',
    group: 'Чтение',
    title: 'Десяток статей',
    description: 'Прочитать десять статей.',
    target: 10,
    metric: 'reads',
  },
  {
    id: 'read-50',
    group: 'Чтение',
    title: 'Полсотни статей',
    description: 'Прочитать пятьдесят статей.',
    target: 50,
    metric: 'reads',
  },
  {
    id: 'read-100',
    group: 'Чтение',
    title: 'Сотня статей',
    description: 'Прочитать сто статей.',
    target: 100,
    metric: 'reads',
  },
  {
    id: 'exercise-1',
    group: 'Задания',
    title: 'Первый практик',
    description: 'Выполнить первое интерактивное задание.',
    target: 1,
    metric: 'exercises',
  },
  {
    id: 'exercise-10',
    group: 'Задания',
    title: 'Десять заданий',
    description: 'Выполнить десять заданий.',
    target: 10,
    metric: 'exercises',
  },
  {
    id: 'exercise-30',
    group: 'Задания',
    title: 'Тридцать заданий',
    description: 'Выполнить тридцать заданий.',
    target: 30,
    metric: 'exercises',
  },
  {
    id: 'exercise-50',
    group: 'Задания',
    title: 'Пятьдесят заданий',
    description: 'Выполнить пятьдесят заданий.',
    target: 50,
    metric: 'exercises',
  },
  {
    id: 'review-10',
    group: 'Повторения',
    title: 'Десять повторений',
    description: 'Повторить десять слов по интервалам.',
    target: 10,
    metric: 'reviews',
  },
  {
    id: 'review-50',
    group: 'Повторения',
    title: 'Пятьдесят повторений',
    description: 'Повторить пятьдесят слов по интервалам.',
    target: 50,
    metric: 'reviews',
  },
  {
    id: 'review-100',
    group: 'Повторения',
    title: 'Сто повторений',
    description: 'Повторить сто слов по интервалам.',
    target: 100,
    metric: 'reviews',
  },
  {
    id: 'word-1',
    group: 'Слова',
    title: 'Первое слово',
    description: 'Добавить первое слово в личный словарь.',
    target: 1,
    metric: 'words',
  },
  {
    id: 'word-10',
    group: 'Слова',
    title: 'Десять слов',
    description: 'Собрать десять слов в личном словаре.',
    target: 10,
    metric: 'words',
  },
  {
    id: 'word-50',
    group: 'Слова',
    title: 'Пятьдесят слов',
    description: 'Собрать пятьдесят слов в личном словаре.',
    target: 50,
    metric: 'words',
  },
  {
    id: 'streak-3',
    group: 'Серия',
    title: 'Три дня',
    description: 'Заниматься три дня подряд.',
    target: 3,
    metric: 'streak',
  },
  {
    id: 'streak-7',
    group: 'Серия',
    title: 'Неделя',
    description: 'Заниматься семь дней подряд.',
    target: 7,
    metric: 'streak',
  },
  {
    id: 'streak-30',
    group: 'Серия',
    title: 'Тридцать дней',
    description: 'Заниматься тридцать дней подряд.',
    target: 30,
    metric: 'streak',
  },
];

export function achievementsFor(stats: AchievementStats): Achievement[] {
  return ACHIEVEMENT_RULES.map((rule) => {
    const value = Math.max(0, Math.floor(stats[rule.metric] || 0));
    return {
      ...rule,
      value,
      earned: value >= rule.target,
      percent: Math.min(100, Math.round((value / rule.target) * 100)),
    };
  }).sort((a, b) => {
    const groups: string[] = [...ACHIEVEMENT_GROUPS];
    return groups.indexOf(a.group) - groups.indexOf(b.group) || a.target - b.target;
  });
}
