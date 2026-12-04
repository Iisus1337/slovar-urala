import type { Metadata } from 'next';
import SlovoliGame from '@/components/SlovoliGame';

export const metadata: Metadata = {
  title: 'Уральское Словоли — игра дня',
  description:
    'Ежедневная игра в слова по словарю Урала: угадайте слово из 5–6 букв за шесть попыток, узнайте ударение, толкование и полную словарную статью.',
};

export default function SlovoliPage() {
  return (
    <main className="slovoli-page">
      <header className="slovoli-page__head">
        <div className="container">
          <p className="eyebrow">Игра дня</p>
          <h1>Уральское Словоли</h1>
          <p className="slovoli-page__descr">
            Угадайте слово из словаря Урала за шесть попыток. После раунда открывается статья:
            ударение, озвучка, толкование и полный текст в словаре.
          </p>
        </div>
      </header>

      <div className="container">
        <SlovoliGame />
      </div>
    </main>
  );
}
