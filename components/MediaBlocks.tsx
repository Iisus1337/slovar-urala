import Link from 'next/link';
import { makeProjection, MAP_FRAME } from '@/lib/mapTypes';

type MapPoint = { lat: string; lng: string; title?: string };

const PlayIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden>
    <path d="M4.6 2.9v10.2L13 8 4.6 2.9Z" fill="currentColor" />
  </svg>
);

const PinIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden>
    <path
      d="M8 14.5s5-4.2 5-8a5 5 0 1 0-10 0c0 3.8 5 8 5 8Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <circle cx="8" cy="6.4" r="1.8" stroke="currentColor" strokeWidth="1.4" />
  </svg>
);

export function VideoBlock({ src, title }: { src: string; title?: string }) {
  return (
    <section className="media-block">
      <header className="media-block__head">
        <span className="media-block__icon">
          <PlayIcon />
        </span>
        <h2 className="media-block__title">Видео по теме</h2>
      </header>
      <div className="embed">
        <iframe
          src={src}
          title={title ? `Видео: ${title}` : 'Видео по теме'}
          loading="lazy"
          allow="clipboard-write; autoplay; encrypted-media; fullscreen"
          allowFullScreen
        />
      </div>
    </section>
  );
}

export function MapBlock({ point, slug }: { point: MapPoint; slug?: string }) {
  const { lat, lng, title } = point;
  const latValue = Number(lat.replace(',', '.'));
  const lngValue = Number(lng.replace(',', '.'));
  const valid = Number.isFinite(latValue) && Number.isFinite(lngValue);
  const position = valid
    ? makeProjection(MAP_FRAME, 300, 190, 16).project(lngValue, latValue)
    : null;
  const label = title ? `${title} на карте` : 'На карте';

  return (
    <section className="media-block media-block--map">
      <header className="media-block__head">
        <span className="media-block__icon">
          <PinIcon />
        </span>
        <h2 className="media-block__title">{label}</h2>
      </header>

      <div className="map-mini">
        <svg viewBox="0 0 300 190" role="img" aria-label={label}>
          <rect className="map-mini__bg" x="0" y="0" width="300" height="190" />
          {[75, 150, 225].map((x) => (
            <line key={`v${x}`} className="map-mini__grid" x1={x} y1="0" x2={x} y2="190" />
          ))}
          {[63, 127].map((y) => (
            <line key={`h${y}`} className="map-mini__grid" x1="0" y1={y} x2="300" y2={y} />
          ))}
          {position ? (
            <>
              <circle className="map-mini__ring" cx={position[0]} cy={position[1]} r="13" />
              <circle className="map-mini__dot" cx={position[0]} cy={position[1]} r="4.5" />
            </>
          ) : (
            <text className="map-mini__fallback" x="150" y="98" textAnchor="middle">
              Координаты не распознаны
            </text>
          )}
        </svg>
      </div>

      <div className="media-block__actions">
        {slug && (
          <Link className="media-block__button" href={`/karta/?slug=${encodeURIComponent(slug)}`}>
            Показать на карте Урала →
          </Link>
        )}
        <a
          className="embed__link"
          href={`https://yandex.ru/maps/?ll=${encodeURIComponent(lng)},${encodeURIComponent(
            lat,
          )}&z=14&pt=${encodeURIComponent(lng)},${encodeURIComponent(lat)}`}
          target="_blank"
          rel="noreferrer noopener"
        >
          Открыть в Яндекс Картах <span aria-hidden>↗</span>
        </a>
      </div>
    </section>
  );
}
