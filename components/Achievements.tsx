'use client';

import { achievementsFor, type AchievementStats } from '@/lib/achievements';

type Props = {
  stats: AchievementStats;
  hint?: string;
};

/** Достижения считаются на лету из прогресса, серии и словаря. */
export default function Achievements({ stats, hint }: Props) {
  const list = achievementsFor(stats);
  const earned = list.filter((item) => item.earned).length;

  return (
    <section className="dash__card" aria-label="Достижения">
      <div className="dash__card-head">
        <h2 className="dash__title">Достижения</h2>
        <span className="dash__count">
          {earned} из {list.length}
        </span>
      </div>
      <p className="dash__hint">
        {hint ??
          'Достижения открываются по прочитанным статьям, заданиям, повторениям, словарю и серии занятий.'}
      </p>
      <ul className="badges">
        {list.map((item) => (
          <li key={item.id} className={`badge${item.earned ? ' is-earned' : ''}`}>
            <span className="badge__head">
              <span className="badge__group">{item.group}</span>
              <span className="badge__mark" aria-hidden>
                {item.earned ? '✓' : '·'}
              </span>
            </span>
            <span className="badge__title">{item.title}</span>
            <span className="badge__desc">{item.description}</span>
            {item.earned ? (
              <span className="badge__done">Получено</span>
            ) : (
              <>
                <span className="badge__bar">
                  <span style={{ width: `${item.percent}%` }} />
                </span>
                <span className="badge__count">
                  {Math.min(item.value, item.target)} / {item.target}
                </span>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
