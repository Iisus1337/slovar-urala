import Link from 'next/link';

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

/**
 * Rutube разрешает встраивание только со своего адреса /play/embed/<id>/.
 * Ссылку из адресной строки браузера (/video/<id>/) в iframe вставить нельзя.
 */
function rutubeEmbedSrc(value: string): string | null {
  const match = value.match(/rutube\.ru\/(?:video|play\/embed)\/([0-9a-zA-Z_-]+)/i);
  if (!match) return null;
  const token = value.match(/[?&]p=([^&\s]+)/)?.[1];
  return `https://rutube.ru/play/embed/${match[1]}/${token ? `?p=${token}` : ''}`;
}

/** Координаты из конструктора: «56.830074», «56,830074» или число. */
function toCoord(value: string | number | undefined): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || !value.trim()) return null;
  const parsed = Number(value.trim().replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
}

export function VideoBlock({ src, title }: { src: string; title?: string }) {
  const isYouTube = /youtube\.com\/watch/.test(src) || /youtu\.be/.test(src);
  const rutubeSrc = rutubeEmbedSrc(src.trim());

  if (isYouTube) {
    const vId = src.match(/(?:v=|embed)([^&?]+)/)?.[1] ?? '';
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
            src={`https://www.youtube.com/embed/${vId}`}
            title={title ? `Видео: ${title}` : 'Видео по теме'}
            loading="lazy"
            allow="clipboard-write; autoplay; encrypted-media; fullscreen"
            allowFullScreen
          />
        </div>
      </section>
    );
  }

  if (rutubeSrc) {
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
            src={rutubeSrc}
            title={title ? `Видео: ${title}` : 'Видео по теме'}
            loading="lazy"
            allow="clipboard-write; autoplay; encrypted-media; fullscreen"
            allowFullScreen
          />
        </div>
      </section>
    );
  }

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

export function MapBlock({ point, slug }: { point: { lat: string | number; lng: string | number; title?: string }; slug?: string }) {
  const lat = toCoord(point.lat);
  const lng = toCoord(point.lng);
  const valid = lat !== null && lng !== null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  const label = point.title ? `${point.title} на карте` : 'На карте';
  const centre = valid ? `${lng},${lat}` : '';
  // Обычную страницу yandex.ru/maps/ в iframe встроить нельзя — только виджет map-widget/v1.
  const widgetSrc = valid
    ? `https://yandex.ru/map-widget/v1/?ll=${centre}&pt=${centre},pm2rdm&z=16&lang=ru_RU`
    : '';
  const openSrc = valid
    ? `https://yandex.ru/maps/?ll=${centre}&pt=${centre},pm2rdm&z=16`
    : 'https://yandex.ru/maps/';

  return (
    <section className="media-block media-block--map">
      <header className="media-block__head">
        <span className="media-block__icon">
          <PinIcon />
        </span>
        <h2 className="media-block__title">{label}</h2>
      </header>

      {valid ? (
        <div className="embed embed--map">
          <iframe
            src={widgetSrc}
            title={label}
            loading="lazy"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="map-mini">
          <svg viewBox="0 0 300 190" role="img" aria-label={label}>
            <rect className="map-mini__bg" x="0" y="0" width="300" height="190" />
            <text className="map-mini__fallback" x="150" y="98" textAnchor="middle">
              Координаты не распознаны
            </text>
          </svg>
        </div>
      )}

      <div className="media-block__actions">
        {slug && (
          <Link className="media-block__button" href={`/karta/?slug=${encodeURIComponent(slug)}`}>
            Показать на карте Урала →
          </Link>
        )}
        <a
          className="embed__link"
          href={openSrc}
          target="_blank"
          rel="noreferrer noopener"
        >
          Открыть в Яндекс Картах <span aria-hidden>↗</span>
        </a>
      </div>
    </section>
  );
}