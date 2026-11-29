import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getSections } from '@/lib/content';
import EditorView from './EditorView';

export const metadata: Metadata = {
  title: 'Редактор статьи — Словарь Урала',
  robots: { index: false, follow: false },
};

export default function Page() {
  const sections = getSections().map((section) => ({ slug: section.slug, title: section.title }));

  return (
    <Suspense
      fallback={
        <main className="cabinet">
          <div className="container cabinet__container">
            <p className="cabinet__loading">Загружаем редактор…</p>
          </div>
        </main>
      }
    >
      <EditorView sections={sections} />
    </Suspense>
  );
}
