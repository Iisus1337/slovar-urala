import type { Metadata } from 'next';
import { Suspense } from 'react';
import LessonEditor from './LessonEditor';

export const metadata: Metadata = {
  title: 'Конструктор уроков — Словарь Урала',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="cabinet">
          <div className="container cabinet__container">
            <p className="cabinet__loading">Загружаем конструктор…</p>
          </div>
        </main>
      }
    >
      <LessonEditor />
    </Suspense>
  );
}
