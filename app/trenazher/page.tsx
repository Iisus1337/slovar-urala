import type { Metadata } from 'next';
import TrainerClient from '@/components/TrainerClient';
import { getEntries } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Мой словарь и тренажёр',
  description:
    '3D-карточки словарных слов: «Знаю» и «Повторить», личный словарь и прогресс, который сохраняется в браузере без аккаунта.',
};

export default function TrainerPage() {
  const count = getEntries().length;

  return (
    <main className="trainer-page">
      <header className="trainer-page__head">
        <div className="container">
          <p className="eyebrow">Словарь Урала</p>
          <h1>Мой словарь и тренажёр</h1>
          <p className="trainer-page__descr">
            Карточки слов из словаря: переверните карточку, чтобы увидеть начало статьи, и отметьте
            «Знаю» или «Повторить». Отобранные слова складываются в «Мой словарь», а прогресс
            сохраняется в браузере — аккаунт не нужен.
          </p>
          <div className="trainer-page__meta">
            <span>{count} слов в тренажёре</span>
            <span>Знаю / Повторить</span>
            <span>Прогресс в браузере</span>
          </div>
        </div>
      </header>

      <div className="container">
        <TrainerClient count={count} />
      </div>
    </main>
  );
}
