/** Рамка карты: покрывает контуры восьми регионов из public/data/ural-regions.json. */
export const MAP_FRAME = { latMin: 50.3, latMax: 62.1, lngMin: 50.8, lngMax: 75.3 };

export type Bounds = { latMin: number; latMax: number; lngMin: number; lngMax: number };

export type MapPoint = {
  slug: string;
  title: string;
  subtitle?: string;
  section: string;
  sectionTitle: string;
  lat: number;
  lng: number;
};

export type MapRegion = {
  slug: string;
  name: string;
  short: string;
  label: [number, number];
  rings: [number, number][][];
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Равнопромежуточная проекция: широта линейна, долгота сжата на косинус
 * средней широты. Контуры регионов и метки статей используют одну и ту же
 * проекцию, поэтому всё совпадает без внешних карт и тайлов.
 */
export function makeProjection(bounds: Bounds, width: number, height: number, pad = 0) {
  const midLat = (bounds.latMin + bounds.latMax) / 2;
  const k = Math.cos((midLat * Math.PI) / 180);
  const spanX = (bounds.lngMax - bounds.lngMin) * k;
  const spanY = bounds.latMax - bounds.latMin;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;
  const scale = Math.min(innerW / spanX, innerH / spanY);
  const offsetX = pad + (innerW - spanX * scale) / 2;
  const offsetY = pad + (innerH - spanY * scale) / 2;

  const project = (lng: number, lat: number): [number, number] => [
    offsetX + (lng - bounds.lngMin) * k * scale,
    offsetY + (bounds.latMax - lat) * scale,
  ];

  return { project, scale };
}
