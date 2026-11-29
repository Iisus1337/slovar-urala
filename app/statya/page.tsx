import type { Metadata } from 'next';
import { Suspense } from 'react';
import ArticlePageView from './ArticlePageView';

export const metadata: Metadata = {
  title: 'Статья — Словарь Урала',
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="cabinet">
          <div className="container cabinet__container">
            <p className="cabinet__loading">Загружаем статью…</p>
          </div>
        </main>
      }
    >
      <ArticlePageView />
    </Suspense>
  );
}
