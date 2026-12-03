'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import ArticleExtras from '@/components/ArticleExtras';
import AudioPlayer from '@/components/AudioPlayer';
import { MapBlock, VideoBlock } from '@/components/MediaBlocks';
import { articleStatus, fetchArticle, normalizeAudioUrl, type ArticleDoc } from '@/lib/articles';

type SectionInfo = { slug: string; title: string };

/** Публичная страница статьи, созданной в конструкторе. */
export default function ArticlePageView() {
  const search = useSearchParams();
  const slug = search.get('slug') ?? '';
  const [article, setArticle] = useState<ArticleDoc | null>(null);
  const [sections, setSections] = useState<SectionInfo[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');

  useEffect(() => {
    fetch('/data/sections.json')
      .then((response) => (response.ok ? response.json() : []))
      .then((data: SectionInfo[]) => setSections(Array.isArray(data) ? data : []))
      .catch(() => setSections([]));
  }, []);

  useEffect(() => {
    if (!slug) {
      setState('missing');
      return;
    }
    let alive = true;
    setState('loading');
    fetchArticle(slug)
      .then((doc) => {
        if (!alive) return;
        setArticle(doc);
        setState(doc ? 'ready' : 'missing');
        if (doc) document.title = `${doc.title} — Словарь Урала`;
      })
      .catch(() => {
        if (alive) setState('missing');
      });
    return () => {
      alive = false;
    };
  }, [slug]);

  const section = article ? sections.find((item) => item.slug === article.section) : undefined;

  if (state === 'loading') {
    return (
      <main className="cabinet">
        <div className="container cabinet__container">
          <p className="cabinet__loading">Загружаем статью…</p>
        </div>
      </main>
    );
  }

  if (!article || state === 'missing') {
    return (
      <main className="info-page">
        <div className="container">
          <nav className="crumbs" aria-label="Хлебные крошки">
            <Link href="/">Главная</Link>
            <span className="crumbs__sep">/</span>
            <span>Статья не найдена</span>
          </nav>
          <h1>Такой статьи нет</h1>
          <p className="entry__grammar">Возможно, ссылка устарела или статью убрали из словаря.</p>
          <p>
            <Link className="btn btn--accent" href="/poisk/">
              Поиск по словарю
            </Link>
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="entry">
      <div className="container">
        <nav className="crumbs" aria-label="Хлебные крошки">
          <Link href="/">Главная</Link>
          <span className="crumbs__sep">/</span>
          {section ? (
            <>
              <Link href={`/${section.slug}/`}>{section.title}</Link>
              <span className="crumbs__sep">/</span>
            </>
          ) : null}
          <span>{article.title}</span>
        </nav>

        <div className="entry__grid">
          <article>
            {articleStatus(article) === 'draft' ? (
              <p className="status status--draft">Черновик — виден только редакции</p>
            ) : null}

            {article.audio ? <AudioPlayer src={normalizeAudioUrl(article.audio)} /> : null}

            <header className="entry__head">
              {section ? <p className="eyebrow">{section.title}</p> : null}
              <h1 className="entry__title">{article.title}</h1>
              {article.subtitle ? <p className="entry__grammar">{article.subtitle}</p> : null}
            </header>

            {article.photo?.src ? (
              <figure className="entry__photo">
                <img src={article.photo.src} alt={article.photo.alt || article.title} />
                {article.photo.alt ? <figcaption>{article.photo.alt}</figcaption> : null}
              </figure>
            ) : null}

            <div className="ornament" aria-hidden>
              ◆
            </div>

            <div className="prose" dangerouslySetInnerHTML={{ __html: article.bodyHtml }} />

            {article.video ? <VideoBlock src={article.video} title={article.title} /> : null}

            {article.map?.lat ? (
              <MapBlock point={{ lat: article.map.lat, lng: article.map.lng, title: article.map.title }} />
            ) : null}

            <ArticleExtras slug={article.slug} title={article.title} />
          </article>

          <aside className="entry__aside">
            <div className="aside-card">
              {section ? (
                <>
                  <p className="eyebrow">Раздел</p>
                  <Link className="aside-card__section" href={`/${section.slug}/`}>
                    {section.title}
                  </Link>
                </>
              ) : null}
              <div className="aside-card__nav">
                <Link href="/poisk/">Поиск по словарю</Link>
                <Link href="/kak-polzovatca-slovar/">Как пользоваться словарём</Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
