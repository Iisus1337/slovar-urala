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

export function MapBlock({ point }: { point: MapPoint }) {
  const { lat, lng, title } = point;
  const src = `https://yandex.ru/map-widget/v1/?ll=${encodeURIComponent(lng)},${encodeURIComponent(
    lat,
  )}&z=14&pt=${encodeURIComponent(lng)},${encodeURIComponent(lat)},pm2rdm`;

  return (
    <section className="media-block media-block--map">
      <header className="media-block__head">
        <span className="media-block__icon">
          <PinIcon />
        </span>
        <h2 className="media-block__title">{title ? `${title} на карте` : 'На карте'}</h2>
      </header>
      <div className="embed embed--map">
        <iframe
          src={src}
          title={title ? `${title} на карте` : 'Яндекс Карта'}
          loading="lazy"
          allowFullScreen
        />
      </div>
      <p className="embed__caption">
        <a
          className="embed__link"
          href={`https://yandex.ru/maps/?ll=${encodeURIComponent(lng)},${encodeURIComponent(lat)}&z=14&pt=${encodeURIComponent(
            lng,
          )},${encodeURIComponent(lat)}`}
          target="_blank"
          rel="noreferrer noopener"
        >
          Открыть в Яндекс Картах
          <span aria-hidden>↗</span>
        </a>
      </p>
    </section>
  );
}
