import type { Metadata } from 'next';
import { Suspense } from 'react';
import LessonView from './LessonView';

export const metadata: Metadata = {
  title: 'Урок — Словарь Урала',
  description: 'Урок по словарю Урала: статьи, задания и мини-тесты, собранные преподавателем.',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="lesson">
          <div className="container">
            <p className="cabinet__loading">Загружаем урок…</p>
          </div>
        </main>
      }
    >
      <LessonView />
    </Suspense>
  );
}
