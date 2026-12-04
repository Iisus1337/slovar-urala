'use client';

import { DAILY_GOALS } from '@/lib/activity';

type Props = {
  goal: number;
  actions: number;
  signedIn: boolean;
  onChange: (goal: number) => void;
};

/** Цель дня: сколько действий сделать сегодня — чтение, задание или повторение. */
export default function DailyGoal({ goal, actions, signedIn, onChange }: Props) {
  const percent = Math.min(100, Math.round((actions / Math.max(1, goal)) * 100));

  return (
    <section className="dash__card" aria-label="Цель дня">
      <div className="dash__card-head">
        <h2 className="dash__title">Цель дня</h2>
        <span className="dash__count">
          {actions} / {goal}
        </span>
      </div>
      <span className="dash__bar">
        <span style={{ width: `${percent}%` }} />
      </span>
      <p className="dash__hint">
        {signedIn
          ? `Сегодня ${actions} из ${goal} действий. Чтение статьи, задание и повторение считаются по разу.`
          : `Сегодня ${actions} из ${goal} действий: выполненные задания. Чтение и повторения пойдут в счёт после входа.`}
      </p>
      <div className="dash__goal-chips" role="group" aria-label="Сколько действий в день">
        {DAILY_GOALS.map((value) => (
          <button
            key={value}
            type="button"
            className={`dash__goal-chip${value === goal ? ' is-active' : ''}`}
            aria-pressed={value === goal}
            onClick={() => onChange(value)}
          >
            {value}
          </button>
        ))}
      </div>
    </section>
  );
}
