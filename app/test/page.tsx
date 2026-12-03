import type { Metadata } from 'next';
import { Suspense } from 'react';
import QuizView from './QuizView';

export const metadata: Metadata = {
  title: 'Мини-тест — Словарь Урала',
  description: 'Мини-тест по карточкам словаря: выберите начало статьи для слова.',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="quiz-page">
          <div className="container">
            <p className="cabinet__loading">Загружаем тест…</p>
          </div>
        </main>
      }
    >
      <QuizView />
    </Suspense>
  );
}
