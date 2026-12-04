'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import Achievements from '@/components/Achievements';
import DailyGoal from '@/components/DailyGoal';
import { useAccess } from '@/components/AccessProvider';
import { useAuth } from '@/components/AuthProvider';
import { DEFAULT_DAILY_GOAL, dayKey, groupSlug, totalDay } from '@/lib/activity';
import type { AchievementStats } from '@/lib/achievements';
import { readLocalState, writeGuestGoal } from '@/lib/local-state';
import { saveGoal } from '@/lib/profile';
import type { ProgressItem } from '@/lib/userdata';

type ArticleRow = { slug: string; title: string; section: string };
type SectionRow = { slug: string; title: string };
type ExerciseRow = { slug: string; group: string; groupTitle: string };
type GroupRow = { slug: string; title: string; href: string };
type HeatCell = { key: string; date: Date; value: number; future: boolean };

const WEEKS = 12;
const HEAT_DAYS = WEEKS * 7;

const GROUP_ORDER = ['grammatica', 'leksika', 'lessons'];
const GROUP_HREFS: Record<string, string> = {
  grammatica: '/grammatica/',
  leksika: '/leksika/',
  lessons: '/razrabotanie_uroki/',
};

function percent(done: number, total: number): number {
  if (!total) return 0;
  return Math.min(100, Math.round((done / total) * 100));
}

function heatLevel(value: number): string {
  if (value <= 0) return '';
  if (value <= 2) return ' is-low';
  if (value <= 6) return ' is-mid';
  return ' is-high';
}

type Props = { progress: ProgressItem[]; wordCount?: number };

export default function Dashboard({ progress, wordCount = 0 }: Props) {
  const { profile } = useAccess();
  const { user } = useAuth();
  const [articles, setArticles] = useState<ArticleRow[]>([]);
  const [sections, setSections] = useState<SectionRow[]>([]);
  const [exercises, setExercises] = useState<ExerciseRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [local, setLocal] = useState<{
    progress: number;
    words: number;
    goal: number;
    todayProgress: number;
  } | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      fetch('/data/articles.json').then((response) => (response.ok ? response.json() : [])),
      fetch('/data/sections.json').then((response) => (response.ok ? response.json() : [])),
      fetch('/data/exercises.json').then((response) => (response.ok ? response.json() : [])),
    ])
      .then(([articleList, sectionList, exerciseList]) => {
        if (!alive) return;
        setArticles(Array.isArray(articleList) ? articleList : []);
        setSections(Array.isArray(sectionList) ? sectionList : []);
        setExercises(Array.isArray(exerciseList) ? exerciseList : []);
        setLoaded(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (user) return;
    const state = readLocalState();
    const today = dayKey();
    setLocal({
      progress: state.progress.length,
      words: state.words.length,
      goal: state.goal ?? DEFAULT_DAILY_GOAL,
      todayProgress: state.progress.filter(
        (item) => dayKey(new Date(item.completedAt)) === today,
      ).length,
    });
  }, [user]);

  const changeGoal = (value: number) => {
    if (user) {
      void saveGoal(user.uid, value).catch(() => {});
      return;
    }
    if (!writeGuestGoal(value)) return;
    setLocal((current) => (current ? { ...current, goal: value } : current));
  };

  const sectionTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of articles) map.set(item.section, (map.get(item.section) ?? 0) + 1);
    return map;
  }, [articles]);

  const doneByGroup = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of progress) {
      const slug = groupSlug(item.groupHref);
      map.set(slug, (map.get(slug) ?? 0) + 1);
    }
    return map;
  }, [progress]);

  const groupTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of exercises) map.set(item.group, (map.get(item.group) ?? 0) + 1);
    return map;
  }, [exercises]);

  const groups = useMemo<GroupRow[]>(() => {
    const map = new Map<string, GroupRow>();
    for (const item of exercises) {
      if (!map.has(item.group)) {
        map.set(item.group, {
          slug: item.group,
          title: item.groupTitle,
          href: GROUP_HREFS[item.group] ?? `/${item.group}/`,
        });
      }
    }
    return [...map.values()].sort(
      (a, b) => GROUP_ORDER.indexOf(a.slug) - GROUP_ORDER.indexOf(b.slug),
    );
  }, [exercises]);

  const today = dayKey();
  const counters = profile?.counters;
  const days = profile?.days ?? {};
  const streak = profile?.streak ?? { current: 0, best: 0, lastDay: '' };
  const todayReviews = days[today]?.v ?? 0;

  const heat = useMemo<HeatCell[]>(() => {
    const cells: HeatCell[] = [];
    const now = new Date();
    now.setHours(12, 0, 0, 0);
    const weekday = (now.getDay() + 6) % 7;
    const start = new Date(now);
    start.setDate(now.getDate() - weekday - (WEEKS - 1) * 7);

    for (let index = 0; index < HEAT_DAYS; index += 1) {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      const key = dayKey(date);
      cells.push({
        key,
        date,
        value: totalDay(days[key]),
        future: date.getTime() > now.getTime(),
      });
    }
    return cells;
  }, [days]);

  if (!user) {
    const guestStats: AchievementStats = {
      reads: 0,
      exercises: local?.progress ?? 0,
      reviews: 0,
      words: local?.words ?? 0,
      streak: 0,
    };
    return (
      <div className="dash">
        {local ? (
          <DailyGoal
            goal={local.goal}
            actions={local.todayProgress}
            signedIn={false}
            onChange={changeGoal}
          />
        ) : null}
        <section className="dash__card">
          <h2 className="dash__title">Войдите, чтобы видеть прогресс</h2>
          <p className="dash__hint">
            Без аккаунта в этом браузере сохранено: заданий — {local?.progress ?? 0}, слов —
            {local?.words ?? 0}. Цель дня остаётся в этом браузере, а после входа данные
            перенесутся в аккаунт.
          </p>
          <div className="dash__actions">
            <Link className="btn btn--accent" href="/vhod/">
              Войти
            </Link>
            <Link className="btn btn--outline" href="/registraciya/">
              Зарегистрироваться
            </Link>
          </div>
        </section>
        <Achievements
          stats={guestStats}
          hint="Без входа доступны достижения за задания и слова; за чтение, повторения и серию — после входа."
        />
      </div>
    );
  }

  const read = counters?.reads ?? 0;
  const doneExercises = counters?.exercises ?? 0;
  const reviews = counters?.reviews ?? 0;
  const goal = profile?.goal ?? DEFAULT_DAILY_GOAL;
  const goalActions = totalDay(days[today]);
  const achievementStats: AchievementStats = {
    reads: read,
    exercises: doneExercises,
    reviews,
    words: wordCount,
    streak: streak.best,
  };

  return (
    <div className="dash">
      <DailyGoal goal={goal} actions={goalActions} signedIn onChange={changeGoal} />

      <section className="dash__stats" aria-label="Общая статистика">
        <div className="dash__stat">
          <span className="dash__num">
            {read} / {articles.length || 498}
          </span>
          <span className="dash__label">статей прочитано</span>
          <span className="dash__bar">
            <span style={{ width: `${percent(read, articles.length || 498)}%` }} />
          </span>
        </div>
        <div className="dash__stat">
          <span className="dash__num">
            {doneExercises} / {exercises.length || 56}
          </span>
          <span className="dash__label">заданий выполнено</span>
          <span className="dash__bar">
            <span style={{ width: `${percent(doneExercises, exercises.length || 56)}%` }} />
          </span>
        </div>
        <div className="dash__stat">
          <span className="dash__num">{streak.current} дн.</span>
          <span className="dash__label">серия занятий · лучшая {streak.best}</span>
        </div>
        <div className="dash__stat">
          <span className="dash__num">{todayReviews}</span>
          <span className="dash__label">повторений сегодня · слов в повторении {reviews}</span>
        </div>
      </section>

      <div className="dash__columns">
        <section className="dash__card">
          <h2 className="dash__title">Разделы словаря</h2>
          {!loaded ? (
            <p className="dash__hint">Загружаем разделы…</p>
          ) : (
            <ul className="dash__rows">
              {sections.map((section) => {
                const total = sectionTotals.get(section.slug) ?? 0;
                const done = counters?.bySection[section.slug] ?? 0;
                return (
                  <li key={section.slug} className="dash__row">
                    <Link href={`/${section.slug}/`} className="dash__row-head">
                      <span className="dash__row-title">{section.title}</span>
                      <span className="dash__row-count">
                        {done} из {total}
                      </span>
                    </Link>
                    <span className="dash__bar">
                      <span style={{ width: `${percent(done, total)}%` }} />
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="dash__card">
          <h2 className="dash__title">Задания</h2>
          {!loaded ? (
            <p className="dash__hint">Загружаем задания…</p>
          ) : (
            <ul className="dash__rows">
              {groups.map((group) => {
                const total = groupTotals.get(group.slug) ?? 0;
                const done = doneByGroup.get(group.slug) ?? 0;
                return (
                  <li key={group.slug} className="dash__row">
                    <Link href={group.href} className="dash__row-head">
                      <span className="dash__row-title">{group.title}</span>
                      <span className="dash__row-count">
                        {done} из {total}
                      </span>
                    </Link>
                    <span className="dash__bar">
                      <span style={{ width: `${percent(done, total)}%` }} />
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="dash__card">
        <h2 className="dash__title">Регулярность</h2>
        <p className="dash__hint">
          Каждая клетка — день: чтение статьи, выполненное задание или повторение слова.
        </p>
        <div
          className="heatmap"
          role="img"
          aria-label={`Активность за последние ${WEEKS} недель`}
        >
          {Array.from({ length: WEEKS }, (_, week) => (
            <div className="heatmap__week" key={week}>
              {Array.from({ length: 7 }, (_, day) => {
                const cell = heat[week * 7 + day];
                if (!cell) return null;
                const todayCell = cell.key === today;
                const label = `${cell.date.toLocaleDateString('ru-RU', {
                  day: 'numeric',
                  month: 'long',
                })}: ${cell.value}`;
                return (
                  <span
                    key={cell.key}
                    className={`heatmap__cell${heatLevel(cell.value)}${todayCell ? ' is-today' : ''}${
                      cell.future ? ' is-future' : ''
                    }`}
                    title={label}
                    aria-label={label}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="heatmap__legend" aria-hidden>
          меньше
          <span className="heatmap__cell" />
          <span className="heatmap__cell is-low" />
          <span className="heatmap__cell is-mid" />
          <span className="heatmap__cell is-high" />
          больше
        </div>
      </section>

      <Achievements stats={achievementStats} />

      <section className="dash__card">
        <h2 className="dash__title">Повторение и практика</h2>
        <p className="dash__hint">
          Повторение слов по системе интервальных повторений и поиск новых статей. Слов с
          ошибками: {counters?.mistakes ?? 0} — их можно повторить в тренажёре.
        </p>
        <div className="dash__actions">
          <Link className="btn btn--accent" href="/trenazher/">
            Открыть тренажёр
          </Link>
          <Link className="btn btn--outline" href="/poisk/">
            Найти статью
          </Link>
        </div>
      </section>
    </div>
  );
}
