import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ArticleExtras from '@/components/ArticleExtras';
import ExerciseFrame from '@/components/ExerciseFrame';
import ExerciseProgress from '@/components/ExerciseProgress';
import FavoriteButton from '@/components/FavoriteButton';
import LiveArticle from '@/components/LiveArticle';
import Markdown from '@/components/Markdown';
import { MapBlock, VideoBlock } from '@/components/MediaBlocks';
import SectionBrowser from '@/components/SectionBrowser';
import SpeakButton from '@/components/SpeakButton';
import WordSaver from '@/components/WordSaver';
import { sortLetters } from '@/lib/alphabet';
import {
  getAllSlugs,
  getEntries,
  getEntriesBySection,
  getEntry,
  getExercise,
  getInfoPage,
  getSection,
  getSections,
  plainText,
} from '@/lib/content';

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

function exerciseGroup(slug: string): { href: string; title: string } {
  if (slug.startsWith('leksika')) return { href: '/leksika/', title: 'Лексика' };
  if (slug.startsWith('grammatica') || slug.startsWith('gzad')) {
    return { href: '/grammatica/', title: 'Грамматика' };
  }
  return { href: '/razrabotanie_uroki/', title: 'Разработанные уроки' };
}

/** Страница-указатель: текст состоит только из списка ссылок на задания. */
function isLinkIndex(body: string): boolean {
  const lines = body
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length >= 3 && lines.every((line) => /^[-*]\s*\[[^\]]+\]\([^)]+\)$/.test(line));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  const entry = getEntry(slug);
  if (entry) {
    const description = plainText(entry.body).slice(0, 180);
    return {
      title: entry.title,
      description,
      openGraph: { title: entry.title, description, type: 'article' },
    };
  }

  const section = getSection(slug);
  if (section) {
    const count = getEntriesBySection(slug).length;
    const description = `${section.title} Урала — ${count} словарных статей в лингворегионоведческом словаре.`;
    return { title: section.title, description };
  }

  const page = getInfoPage(slug);
  if (page) {
    return { title: page.title, description: page.descr || plainText(page.body).slice(0, 180) };
  }

  const exercise = getExercise(slug);
  if (exercise) {
    return { title: exercise.title, description: exercise.descr };
  }

  return {};
}

export default async function SlugPage({ params }: Props) {
  const { slug } = await params;

  const entry = getEntry(slug);
  if (entry) return <EntryView slug={slug} />;

  const section = getSection(slug);
  if (section) return <SectionView slug={slug} />;

  const page = getInfoPage(slug);
  if (page) return <InfoView slug={slug} />;

  const exercise = getExercise(slug);
  if (exercise) return <ExerciseView slug={slug} />;

  notFound();
}

/* --------------------------------- article -------------------------------- */

function EntryView({ slug }: { slug: string }) {
  const entry = getEntry(slug)!;
  const section = getSection(entry.section);
  const siblings = getEntriesBySection(entry.section);
  const index = siblings.findIndex((e) => e.slug === entry.slug);
  const prev = index > 0 ? siblings[index - 1] : undefined;
  const next = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : undefined;
  const letters = sortLetters([...new Set(siblings.map((e) => e.letter))]);

  return (
    <main className="entry">
      <div className="container">
        <nav className="crumbs" aria-label="Хлебные крошки">
          <Link href="/">Главная</Link>
          <span className="crumbs__sep">/</span>
          {section ? <Link href={`/${section.slug}/`}>{section.title}</Link> : null}
          {section ? <span className="crumbs__sep">/</span> : null}
          <span>{entry.title}</span>
        </nav>

        <div className="entry__grid">
          <article>
            <LiveArticle
              slug={entry.slug}
              eyebrow={section?.title}
              title={entry.title}
              subtitle={entry.subtitle}
              audio={entry.audio}
              favorite={
                <>
                  <FavoriteButton
                    slug={entry.slug}
                    title={entry.title}
                    section={section?.title}
                    sectionHref={section ? `/${section.slug}/` : undefined}
                  />
                  <WordSaver slug={entry.slug} title={entry.title} section={section?.title} />
                  <SpeakButton text={entry.title} />
                </>
              }
            >
              <div className="ornament" aria-hidden>
                ◆
              </div>

              <Markdown className="prose">{entry.body}</Markdown>

              {entry.video && <VideoBlock src={entry.video} title={entry.title} />}

              {entry.map && <MapBlock point={entry.map} slug={entry.slug} />}
            </LiveArticle>

            <nav className="pager" aria-label="Соседние статьи">
              {prev ? (
                <Link href={`/${prev.slug}/`}>
                  <span className="pager__label">← Предыдущая</span>
                  <span className="pager__title">{prev.title}</span>
                </Link>
              ) : (
                <div />
              )}
              {next ? (
                <Link href={`/${next.slug}/`} className="pager__next">
                  <span className="pager__label">Следующая →</span>
                  <span className="pager__title">{next.title}</span>
                </Link>
              ) : (
                <div />
              )}
            </nav>

            <ArticleExtras slug={entry.slug} title={entry.title} section={entry.section} />
          </article>

          <aside className="entry__aside">
            <div className="aside-card">
              {section && (
                <>
                  <p className="eyebrow">Раздел</p>
                  <Link className="aside-card__section" href={`/${section.slug}/`}>
                    {section.title}
                  </Link>
                  <p className="aside-card__count">{siblings.length} статей</p>
                  <div className="alphabet alphabet--compact" aria-label="Буквы раздела">
                    {letters.map((letter) => (
                      <a key={letter} href={`/${section.slug}/#letter-${letter}`}>
                        {letter}
                      </a>
                    ))}
                  </div>
                </>
              )}
              <div className="aside-card__nav">
                <Link href="/poisk/">Поиск по словарю</Link>
                <Link href="/kak-polzovatca-slovar/">Как пользоваться словарём</Link>
                <Link href="/spisok-sokr/">Список сокращений</Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

/* --------------------------------- section -------------------------------- */

function SectionView({ slug }: { slug: string }) {
  const section = getSection(slug)!;
  const entries = getEntriesBySection(slug);

  return (
    <main>
      <header className="page-hero">
        {section.image && (
          <div
            className="page-hero__bg"
            style={{ backgroundImage: `url(${section.image})` }}
            aria-hidden
          />
        )}
        <div className="container">
          <p className="eyebrow">Раздел словаря</p>
          <h1>{section.title}</h1>
          {section.subtitle && <p className="page-hero__descr">{section.subtitle}</p>}
          <div className="page-hero__meta">
            <span>{entries.length} статей</span>
            <span>Алфавитный указатель</span>
          </div>
        </div>
      </header>

      <div className="container">
        {section.intro && (
          <div style={{ paddingTop: 42 }}>
            <Markdown className="prose">{section.intro}</Markdown>
          </div>
        )}
        <SectionBrowser
          section={section.slug}
          entries={entries.map((e) => ({
            slug: e.slug,
            title: e.title,
            subtitle: e.subtitle,
            letter: e.letter,
          }))}
        />
      </div>
    </main>
  );
}

/* ---------------------------------- page ---------------------------------- */

function InfoView({ slug }: { slug: string }) {
  const page = getInfoPage(slug)!;
  const sections = getSections();
  const total = getEntries().length;

  return (
    <main className="info-page">
      <div className="container">
        <nav className="crumbs" aria-label="Хлебные крошки">
          <Link href="/">Главная</Link>
          <span className="crumbs__sep">/</span>
          <span>{page.title}</span>
        </nav>

        <div className="info-page__layout">
          <article>
            <h1>{page.title}</h1>
            {page.descr && <p className="entry__grammar">{page.descr}</p>}
            <Markdown className={isLinkIndex(page.body) ? 'prose prose--index' : 'prose'}>
              {page.body}
            </Markdown>
          </article>

          <aside>
            <div className="aside-card">
              <p className="eyebrow">Словарь</p>
              <p className="aside-card__count">{total} статей в шести разделах</p>
              <div className="alphabet alphabet--compact">
                <a href="/poisk/">Поиск</a>
              </div>
              <div className="aside-card__nav">
                {sections.map((section) => (
                  <Link key={section.slug} href={`/${section.slug}/`}>
                    {section.title} — {getEntriesBySection(section.slug).length}
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

/* -------------------------------- exercise -------------------------------- */

function ExerciseView({ slug }: { slug: string }) {
  const exercise = getExercise(slug)!;
  const group = exerciseGroup(slug);

  return (
    <main className="exercise">
      <div className="container">
        <nav className="crumbs" aria-label="Хлебные крошки">
          <Link href="/">Главная</Link>
          <span className="crumbs__sep">/</span>
          <Link href={group.href}>{group.title}</Link>
          <span className="crumbs__sep">/</span>
          <span>{exercise.title}</span>
        </nav>

        <div className="exercise__head">
          <div>
            <h1>{exercise.title}</h1>
            {exercise.descr && <p className="exercise__descr">{exercise.descr}</p>}
            <p className="exercise__meta">
              <span className="exercise__badge">{group.title}</span>
              <span>Интерактивное задание</span>
            </p>
          </div>
          <div className="exercise__actions">
            <ExerciseProgress
              slug={slug}
              title={exercise.title}
              group={group.title}
              groupHref={group.href}
            />
            <a
              className="exercise__open"
              href={`/exercises/${slug}.html`}
              target="_blank"
              rel="noreferrer"
            >
              Открыть в новой вкладке ↗
            </a>
          </div>
        </div>

        <ExerciseFrame src={`/exercises/${slug}.html`} title={exercise.title} />
      </div>
    </main>
  );
}
