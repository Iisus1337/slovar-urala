'use client';

import { useEffect, useState } from 'react';
import { articleStatus, fetchArticle, normalizeAudioUrl, type ArticleDoc } from '@/lib/articles';
import AudioPlayer from './AudioPlayer';
import GrammarNote from './GrammarNote';
import { MapBlock, VideoBlock } from './MediaBlocks';
import StressedTitle from './StressedTitle';

type Props = {
  slug: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  audio?: string;
  favorite?: React.ReactNode;
  children: React.ReactNode;
};

/**
 * Показывает статью из конструктора, если её правили после публикации сайта.
 * Иначе остаётся статическая версия, собранная из файлов контента.
 */
export default function LiveArticle({ slug, eyebrow, title, subtitle, audio, favorite, children }: Props) {
  const [override, setOverride] = useState<ArticleDoc | null>(null);

  useEffect(() => {
    let alive = true;
    fetchArticle(slug)
      .then((doc) => {
        if (alive && doc) setOverride(doc);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [slug]);

  const shownTitle = override?.title || title;
  const shownSubtitle = override ? override.subtitle : subtitle;
  const shownAudio = normalizeAudioUrl(override ? override.audio : audio);

  return (
    <>
      {shownAudio ? <AudioPlayer src={shownAudio} /> : null}

      <header className="entry__head">
        {override && articleStatus(override) === 'draft' ? (
          <p className="status status--draft">Черновик — виден только редакции</p>
        ) : null}
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="entry__title">
          <StressedTitle text={shownTitle} />
        </h1>
        <GrammarNote text={shownSubtitle} />
        {favorite}
      </header>

      {override?.photo?.src ? (
        <figure className="entry__photo">
          <img src={override.photo.src} alt={override.photo.alt || shownTitle} />
          {override.photo.alt ? <figcaption>{override.photo.alt}</figcaption> : null}
        </figure>
      ) : null}

      {override ? (
        <>
          <div className="ornament" aria-hidden>
            ◆
          </div>
          <div className="prose" dangerouslySetInnerHTML={{ __html: override.bodyHtml }} />
          {override.video ? <VideoBlock src={override.video} title={shownTitle} /> : null}
          {override.map?.lat ? (
            <MapBlock point={{ lat: override.map.lat, lng: override.map.lng, title: override.map.title }} />
          ) : null}
        </>
      ) : (
        children
      )}
    </>
  );
}
