import type { Metadata } from 'next';
import fs from 'node:fs';
import path from 'node:path';
import MapClient from '@/components/MapClient';
import { getSections } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Карта Урала',
  description:
    'Схематичная карта Урала: статьи словаря нанесены на контуры восьми регионов, метка открывает карточку слова и статью.',
};

/** Точки читаем при сборке только ради счётчика в шапке — сами данные грузит клиент. */
function countPoints(): number {
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), 'public', 'data', 'map-points.json'), 'utf8');
    const list = JSON.parse(raw) as unknown[];
    return Array.isArray(list) ? list.length : 0;
  } catch {
    return 0;
  }
}

export default function MapPage() {
  const count = countPoints();
  const sections = getSections().map((section) => section.title);

  return (
    <main className="map-page">
      <header className="map-page__head">
        <div className="container">
          <p className="eyebrow">Словарь Урала</p>
          <h1>Карта Урала</h1>
          <p className="map-page__descr">
            География словаря: статьи с координатами нанесены на схематичные контуры восьми
            регионов Урала. Нажмите метку — откроется карточка слова со ссылкой на статью; масштаб
            меняется кнопками и колесом мыши, карту можно перетаскивать. Приближайте плотные
            скопления меток — на глубине карта показывает подробные контуры и более частую сетку.
          </p>
          <div className="map-page__meta">
            <span>{count ? `${count} статей на карте` : 'Статьи на карте'}</span>
            <span>Схема без внешних тайлов</span>
            <span>Работает офлайн</span>
          </div>
        </div>
      </header>

      <div className="container">
        <MapClient sections={sections} count={count} />
      </div>
    </main>
  );
}
