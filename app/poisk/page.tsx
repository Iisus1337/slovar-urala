import type { Metadata } from 'next';
import SearchClient from '@/components/SearchClient';
import { getEntries } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Поиск по словарю',
  description: 'Поиск по названиям и текстам всех словарных статей.',
};

export default function SearchPage() {
  const count = getEntries().length;

  return (
    <main className="search-page">
      <div className="container">
        <p className="eyebrow">Словарь Урала</p>
        <h1>Поиск по словарю</h1>
        <SearchClient count={count} />
      </div>
    </main>
  );
}
