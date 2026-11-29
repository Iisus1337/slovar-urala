'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import FirebaseSetupNotice from '@/components/FirebaseSetupNotice';
import PhotoDropzone from '@/components/PhotoDropzone';
import { articleErrorText, articleHref, deleteArticle, fetchArticle, saveArticle, slugify, type ArticleDoc } from '@/lib/articles';
import { markdownToHtml } from '@/lib/markdown';
import { ensureRole, type Role } from '@/lib/roles';

type SectionOption = { slug: string; title: string };

type Form = {
  title: string;
  subtitle: string;
  section: string;
  body: string;
  video: string;
  mapLat: string;
  mapLng: string;
  mapTitle: string;
  photoSrc: string;
  photoAlt: string;
};

const EMPTY: Form = {
  title: '',
  subtitle: '',
  section: '',
  body: '',
  video: '',
  mapLat: '',
  mapLng: '',
  mapTitle: '',
  photoSrc: '',
  photoAlt: '',
};

export default function EditorView({ sections }: { sections: SectionOption[] }) {
  const search = useSearchParams();
  const slugParam = search.get('slug') ?? '';
  const isNewParam = search.get('new') === '1';

  const { user, ready, configured } = useAuth();
  const [role, setRole] = useState<Role | null>(null);
  const [roleReady, setRoleReady] = useState(false);
  const [form, setForm] = useState<Form>(EMPTY);
  const [slug, setSlug] = useState(slugParam);
  const [isNew, setIsNew] = useState(isNewParam || !slugParam);
  const [hasOverride, setHasOverride] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    if (!user) {
      setRoleReady(ready);
      return;
    }
    let alive = true;
    ensureRole(user.uid, user.email)
      .then((value) => {
        if (alive) setRole(value);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setRoleReady(true);
      });
    return () => {
      alive = false;
    };
  }, [user, ready]);

  // Загружаем статью: сначала версию из конструктора, затем исходную из файлов.
  useEffect(() => {
    if (!roleReady) return;
    if (isNewParam || !slugParam) {
      setForm({ ...EMPTY, section: sections[0]?.slug ?? '' });
      setSlug('');
      setIsNew(true);
      setLoaded(true);
      return;
    }
    let alive = true;
    (async () => {
      let source: Partial<ArticleDoc & { map: { lat: string; lng: string; title?: string } | null }> | null = null;
      try {
        source = await fetchArticle(slugParam);
        if (source) setHasOverride(true);
      } catch {
        source = null;
      }
      if (!source) {
        try {
          const response = await fetch(`/data/articles/${encodeURIComponent(slugParam)}.json`);
          if (response.ok) source = await response.json();
        } catch {
          source = null;
        }
      }
      if (!alive) return;
      const data = source ?? {};
      setForm({
        title: data.title ?? '',
        subtitle: data.subtitle ?? '',
        section: data.section ?? sections[0]?.slug ?? '',
        body: data.body ?? '',
        video: data.video ?? '',
        mapLat: data.map?.lat ?? '',
        mapLng: data.map?.lng ?? '',
        mapTitle: data.map?.title ?? '',
        photoSrc: data.photo?.src ?? '',
        photoAlt: data.photo?.alt ?? '',
      });
      setSlug(slugParam);
      setIsNew(Boolean((data as ArticleDoc).isNew) && !hasOverride ? true : Boolean((data as ArticleDoc).isNew));
      setLoaded(true);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleReady, slugParam, isNewParam]);

  const previewHtml = useMemo(() => markdownToHtml(form.body), [form.body]);
  const allowed = role === 'admin' || role === 'editor';

  const onSave = async () => {
    if (!user) return;
    const title = form.title.trim();
    if (!title) {
      setError('Добавьте заголовок статьи.');
      return;
    }
    if (!form.section) {
      setError('Выберите раздел словаря.');
      return;
    }
    if (!form.body.trim()) {
      setError('Добавьте текст статьи.');
      return;
    }
    const nextSlug = isNew ? slugify(title) || `statya-${Date.now()}` : slug;
    setBusy(true);
    setError('');
    setSaved('');
    try {
      const article: ArticleDoc = {
        slug: nextSlug,
        title,
        subtitle: form.subtitle.trim() || undefined,
        section: form.section,
        body: form.body.trim(),
        bodyHtml: markdownToHtml(form.body),
        photo: form.photoSrc.trim() ? { src: form.photoSrc.trim(), alt: form.photoAlt.trim() } : undefined,
        video: form.video.trim() || undefined,
        map:
          form.mapLat.trim() && form.mapLng.trim()
            ? { lat: form.mapLat.trim(), lng: form.mapLng.trim(), title: form.mapTitle.trim() || undefined }
            : undefined,
        updatedAt: Date.now(),
        updatedBy: user.email ?? user.uid,
        isNew: isNew || !slugParam,
      };
      await saveArticle(article);
      setSlug(nextSlug);
      setForm((current) => ({ ...current, title }));
      setHasOverride(true);
      setSaved('Сохранено. Статья уже видна на сайте.');
    } catch (caught) {
      setError(articleErrorText(caught, 'Не удалось сохранить статью. Попробуйте ещё раз.'));
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async () => {
    if (!slug) return;
    const question = isNew
      ? 'Удалить статью и убрать её с сайта?'
      : 'Вернуть исходную версию статьи из файлов сайта?';
    if (!window.confirm(question)) return;
    setBusy(true);
    setError('');
    try {
      await deleteArticle(slug);
      setHasOverride(false);
      if (isNew) {
        window.location.href = '/redakciya/';
        return;
      }
      setSaved('Статья возвращена к исходной версии.');
      window.location.reload();
    } catch (caught) {
      setError(articleErrorText(caught, 'Не удалось удалить статью.'));
    } finally {
      setBusy(false);
    }
  };

  if (!configured) {
    return (
      <main className="cabinet">
        <div className="container cabinet__container">
          <FirebaseSetupNotice />
        </div>
      </main>
    );
  }

  if (!roleReady) {
    return (
      <main className="cabinet">
        <div className="container cabinet__container">
          <p className="cabinet__loading">Проверяем доступ…</p>
        </div>
      </main>
    );
  }

  if (!user || !allowed) {
    return (
      <main className="cabinet">
        <div className="container cabinet__container">
          <div className="auth__card cabinet__guest">
            <p className="eyebrow">Конструктор статей</p>
            <h1>Доступ только для контент-менеджеров</h1>
            <p className="auth__lead">Войдите под учётной записью редакции, чтобы добавлять и редактировать статьи.</p>
            <div className="cabinet__actions">
              <Link className="btn btn--accent" href="/vhod/">
                Войти
              </Link>
              <Link className="btn btn--outline" href="/kabinet/">
                Личный кабинет
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="cabinet">
      <div className="container cabinet__container">
        <nav className="crumbs" aria-label="Хлебные крошки">
          <Link href="/redakciya/">Редакция</Link>
          <span className="crumbs__sep">/</span>
          <span>{isNew ? 'Новая статья' : form.title || 'Статья'}</span>
        </nav>

        <header className="cabinet__head">
          <div className="cabinet__identity">
            <p className="eyebrow">{isNew ? 'Новая статья' : 'Редактирование'}</p>
            <h1>{form.title || 'Без названия'}</h1>
          </div>
          <div className="editor__head-actions">
            <button type="button" className="btn btn--outline" onClick={() => setPreview((value) => !value)}>
              {preview ? 'К редактированию' : 'Предпросмотр'}
            </button>
            <button type="button" className="btn btn--accent" onClick={onSave} disabled={busy || !loaded}>
              {busy ? 'Сохраняем…' : 'Сохранить'}
            </button>
          </div>
        </header>

        {error ? <p className="form-note form-note--error">{error}</p> : null}
        {saved ? (
          <p className="form-note form-note--ok">
            {saved}{' '}
            <a href={articleHref(slug, isNew)} target="_blank" rel="noreferrer">
              Открыть статью ↗
            </a>
          </p>
        ) : null}

        {preview ? (
          <div className="editor__preview">
            <p className="eyebrow">{sections.find((s) => s.slug === form.section)?.title}</p>
            <h1 className="entry__title">{form.title || 'Заголовок статьи'}</h1>
            {form.subtitle ? <p className="entry__grammar">{form.subtitle}</p> : null}
            {form.photoSrc ? (
              <figure className="entry__photo">
                <img src={form.photoSrc} alt={form.photoAlt || form.title} />
                {form.photoAlt ? <figcaption>{form.photoAlt}</figcaption> : null}
              </figure>
            ) : null}
            <div className="prose" dangerouslySetInnerHTML={{ __html: previewHtml }} />
          </div>
        ) : (
          <div className="editor__grid">
            <section className="editor__main">
              <label className="field">
                <span>Заголовок — словарная единица</span>
                <input
                  type="text"
                  value={form.title}
                  placeholder="МАЛАХИ́Т"
                  onChange={(event) => set('title', event.target.value)}
                />
              </label>

              <label className="field">
                <span>Подзаголовок — грамматика, произношение</span>
                <input
                  type="text"
                  value={form.subtitle}
                  placeholder="сущ. м. р., -а"
                  onChange={(event) => set('subtitle', event.target.value)}
                />
              </label>

              <label className="field">
                <span>Текст статьи (markdown: **жирный**, *курсив*, списки, [ссылки](/agat/))</span>
                <textarea
                  className="editor__textarea"
                  value={form.body}
                  rows={18}
                  placeholder="Начните с определения: **Малахит** — минерал…"
                  onChange={(event) => set('body', event.target.value)}
                />
              </label>
            </section>

            <aside className="editor__side">
              <label className="field">
                <span>Раздел словаря</span>
                <select value={form.section} onChange={(event) => set('section', event.target.value)}>
                  <option value="">— выберите раздел —</option>
                  {sections.map((section) => (
                    <option key={section.slug} value={section.slug}>
                      {section.title}
                    </option>
                  ))}
                </select>
              </label>

              <div className="field">
                <span>Фото статьи</span>
                <PhotoDropzone
                  src={form.photoSrc}
                  alt={form.photoAlt}
                  onChange={(value) => {
                    set('photoSrc', value.src);
                    set('photoAlt', value.alt);
                  }}
                />
              </div>

              <label className="field">
                <span>Видео по ссылке (Rutube, YouTube, VK)</span>
                <input
                  type="text"
                  value={form.video}
                  placeholder="https://rutube.ru/play/embed/…"
                  onChange={(event) => set('video', event.target.value)}
                />
              </label>

              <fieldset className="editor__map">
                <legend>Интерактивная карта</legend>
                <div className="editor__map-row">
                  <label className="field">
                    <span>Широта</span>
                    <input type="text" value={form.mapLat} placeholder="57.852511" onChange={(event) => set('mapLat', event.target.value)} />
                  </label>
                  <label className="field">
                    <span>Долгота</span>
                    <input type="text" value={form.mapLng} placeholder="61.694524" onChange={(event) => set('mapLng', event.target.value)} />
                  </label>
                </div>
                <label className="field">
                  <span>Подпись на карте</span>
                  <input type="text" value={form.mapTitle} placeholder="Алапаевск" onChange={(event) => set('mapTitle', event.target.value)} />
                </label>
                <p className="field__hint">Координаты можно скопировать из Яндекс Карт: правая кнопка → «Что здесь?».</p>
              </fieldset>

              <div className="editor__meta">
                <p className="cabinet__email">
                  Адрес: {isNew ? `/statya/?slug=${slugify(form.title) || '…'}` : `/${slug}/`}
                </p>
                {hasOverride && !isNew ? (
                  <button type="button" className="cabinet__remove" onClick={onDelete} disabled={busy}>
                    Вернуть версию из файлов
                  </button>
                ) : null}
                {isNew ? (
                  <button type="button" className="cabinet__remove" onClick={onDelete} disabled={busy || !slug}>
                    Удалить статью
                  </button>
                ) : null}
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
