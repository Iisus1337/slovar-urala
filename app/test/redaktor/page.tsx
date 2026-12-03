import type { Metadata } from 'next';
import { Suspense } from 'react';
import QuizEditor from './QuizEditor';

export const metadata: Metadata = {
  title: 'Конструктор тестов — Словарь Урала',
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
      <QuizEditor />
    </Suspense>
  );
}
