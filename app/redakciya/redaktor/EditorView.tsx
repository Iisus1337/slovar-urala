'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import AudioField from '@/components/AudioField';
import AudioPlayer from '@/components/AudioPlayer';
import { useAuth } from '@/components/AuthProvider';
import FirebaseSetupNotice from '@/components/FirebaseSetupNotice';
import { MapBlock, VideoBlock } from '@/components/MediaBlocks';
import PhotoDropzone from '@/components/PhotoDropzone';
import { useAccess } from '@/components/AccessProvider';
import {
  articleErrorText,
  articleHref,
  articleStatus,
  deleteArticle,
  fetchArticle,
  normalizeAudioUrl,
  saveArticle,
  slugify,
  type ArticleDoc,
  type ArticleStatus,
} from '@/lib/articles';
import {
  insertRedLine as insertRedLineEdit,
  toggleLinePrefix as toggleLinePrefixEdit,
  wrapSelection as wrapSelectionEdit,
  type TextEdit,
} from '@/lib/editor-format';
import { markdownToHtml } from '@/lib/markdown';

type SectionOption = { slug: string; title: string };

type Form = {
  title: string;
  subtitle: string;
  section: string;
  status: ArticleStatus;
  body: string;
  video: string;
  audio: string;
  coords: string;
  mapTitle: string;
  photoSrc: string;
  photoAlt: string;
};

const EMPTY: Form = {
  title: '',
  subtitle: '',
  section: '',
  status: 'draft',
  body: '',
  video: '',
  audio: '',
  coords: '',
  mapTitle: '',
  photoSrc: '',
  photoAlt: '',
};

/** «56.830074, 60.599284» или «56.830074 60.599284» → координаты карты. */
function parseCoords(value: string): { lat: string; lng: string } | null {
  const parts = value.trim().split(/[,;\s]+/).filter(Boolean);
  if (parts.length !== 2) return null;
  const numeric = /^-?\d{1,3}(\.\d+)?$/;
  if (!numeric.test(parts[0]) || !numeric.test(parts[1])) return null;
  return { lat: parts[0], lng: parts[1] };
}

export default function EditorView({ sections }: { sections: SectionOption[] }) {
  const search = useSearchParams();
  const slugParam = search.get('slug') ?? '';
  const isNewParam = search.get('new') === '1';

  const { user, configured } = useAuth();
  const { ready: accessReady, can } = useAccess();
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
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);

  /** Кнопка «Ссылка»: оборачивает выделение в markdown-ссылку [текст](адрес). */
  const insertLink = () => {
    const area = bodyRef.current;
    const value = form.body;
    const start = area?.selectionStart ?? value.length;
    const end = area?.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const typed = window.prompt(
      'Адрес ссылки — https://… или страница сайта вида /agat/',
      /^https?:\/\//i.test(selected) ? selected : '',
    );
    if (typed === null) return;
    const raw = typed.trim();
    if (!raw) return;
    const href = /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(raw) ? raw : `https://${raw}`;
    const label = selected || 'текст ссылки';
    const snippet = `[${label}](${href})`;

    // Возвращаем курсор в текст: выделенное остаётся словом ссылки,
    // а подставленный «текст ссылки» выделяется, чтобы его сразу заменить.
    const from = selected ? start + snippet.length : start + 1;
    const to = selected ? from : from + label.length;
    applyEdit({
      value: `${value.slice(0, start)}${snippet}${value.slice(end)}`,
      start: from,
      end: to,
    });
  };

  /** Применяет правку к тексту и возвращает курсор/выделение на место. */
  const applyEdit = (edit: TextEdit) => {
    set('body', edit.value);
    window.requestAnimationFrame(() => {
      const area = bodyRef.current;
      if (!area) return;
      area.focus();
      area.setSelectionRange(edit.start, edit.end);
    });
  };

  /** Жирный и курсив: оборачивает выделение или снимает обёртку. */
  const wrapSelection = (marker: string) => {
    const area = bodyRef.current;
    const value = form.body;
    const start = area?.selectionStart ?? value.length;
    const end = area?.selectionEnd ?? value.length;
    applyEdit(wrapSelectionEdit(value, start, end, marker));
  };

  /** Подзаголовок, список, цитата: ставит или снимает префикс у строк. */
  const toggleLinePrefix = (prefix: string) => {
    const area = bodyRef.current;
    const value = form.body;
    const start = area?.selectionStart ?? 0;
    const end = area?.selectionEnd ?? start;
    applyEdit(toggleLinePrefixEdit(value, start, end, prefix));
  };

  /** Красная строка — отступ первой строки текущего абзаца. */
  const insertRedLine = () => {
    const area = bodyRef.current;
    const value = form.body;
    const start = area?.selectionStart ?? value.length;
    applyEdit(insertRedLineEdit(value, start));
  };

  // Загружаем статью: сначала версию из конструктора, затем исходную из файлов.
  useEffect(() => {
    if (!accessReady) return;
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
        status: articleStatus(data),
        body: data.body ?? '',
        video: data.video ?? '',
        audio: data.audio ?? '',
        coords: data.map ? [data.map.lat, data.map.lng].filter(Boolean).join(', ') : '',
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
  }, [accessReady, slugParam, isNewParam]);

  const previewHtml = useMemo(() => markdownToHtml(form.body), [form.body]);
  const previewAudio = normalizeAudioUrl(form.audio);
  const previewPoint = parseCoords(form.coords);
  const allowed = can('edit_articles');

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
    const point = parseCoords(form.coords);
    if (form.coords.trim() && !point) {
      setError('Координаты запишите в формате «широта, долгота» — например 56.830074, 60.599284.');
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
        status: form.status,
        body: form.body.trim(),
        bodyHtml: markdownToHtml(form.body),
        photo: form.photoSrc.trim() ? { src: form.photoSrc.trim(), alt: form.photoAlt.trim() } : undefined,
        video: form.video.trim() || undefined,
        audio: normalizeAudioUrl(form.audio) || undefined,
        map: point ? { lat: point.lat, lng: point.lng, title: form.mapTitle.trim() || undefined } : undefined,
        updatedAt: Date.now(),
        updatedBy: user.email ?? user.uid,
        isNew: isNew || !slugParam,
      };
      await saveArticle(article);
      setSlug(nextSlug);
      setForm((current) => ({ ...current, title }));
      setHasOverride(true);
      setSaved(
        form.status === 'published'
          ? 'Сохранено. Статья уже видна на сайте.'
          : 'Черновик сохранён — его видит только редакция.',
      );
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

  if (!accessReady) {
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
            {previewAudio ? <AudioPlayer src={previewAudio} /> : null}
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
            {form.video.trim() ? <VideoBlock src={form.video.trim()} title={form.title} /> : null}
            {previewPoint ? (
              <MapBlock point={{ ...previewPoint, title: form.mapTitle.trim() || undefined }} />
            ) : null}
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

              <div className="field">
                <span>Текст статьи</span>
                <div className="editor__toolbar" role="toolbar" aria-label="Форматирование текста">
                  <div className="editor__tool-group" role="group" aria-label="Начертание">
                    <button
                      type="button"
                      className="editor__tool editor__tool--icon"
                      onClick={() => wrapSelection('**')}
                      title="Жирный — Ctrl+B"
                      aria-label="Жирный текст"
                    >
                      <strong>Ж</strong>
                    </button>
                    <button
                      type="button"
                      className="editor__tool editor__tool--icon"
                      onClick={() => wrapSelection('*')}
                      title="Курсив — Ctrl+I"
                      aria-label="Курсив"
                    >
                      <em>К</em>
                    </button>
                  </div>
                  <div className="editor__tool-group" role="group" aria-label="Абзац и структура">
                    <button
                      type="button"
                      className="editor__tool"
                      onClick={insertRedLine}
                      title="Красная строка — отступ первой строки абзаца"
                    >
                      Красная строка
                    </button>
                    <button
                      type="button"
                      className="editor__tool"
                      onClick={() => toggleLinePrefix('## ')}
                      title="Сделать строку подзаголовком"
                    >
                      Подзаголовок
                    </button>
                    <button
                      type="button"
                      className="editor__tool"
                      onClick={() => toggleLinePrefix('- ')}
                      title="Маркированный список"
                    >
                      Список
                    </button>
                    <button
                      type="button"
                      className="editor__tool"
                      onClick={() => toggleLinePrefix('> ')}
                      title="Цитата"
                    >
                      Цитата
                    </button>
                  </div>
                  <div className="editor__tool-group" role="group" aria-label="Ссылки">
                    <button type="button" className="editor__tool" onClick={insertLink} title="Вставить гиперссылку">
                      Ссылка
                    </button>
                  </div>
                  <span className="editor__tool-hint">
                    Выделите текст и нажмите кнопку. Ctrl+B — жирный, Ctrl+I — курсив. «Красная строка» ставит отступ у текущего абзаца.
                  </span>
                </div>
                <textarea
                  ref={bodyRef}
                  id="article-body"
                  aria-label="Текст статьи"
                  className="editor__textarea"
                  value={form.body}
                  rows={18}
                  placeholder="Начните с определения: **Малахит** — минерал…"
                  onChange={(event) => set('body', event.target.value)}
                  onKeyDown={(event) => {
                    if (!(event.ctrlKey || event.metaKey)) return;
                    const key = event.key.toLowerCase();
                    if (key === 'b') {
                      event.preventDefault();
                      wrapSelection('**');
                    }
                    if (key === 'i') {
                      event.preventDefault();
                      wrapSelection('*');
                    }
                  }}
                />
              </div>
            </section>

            <aside className="editor__side">
              <label className="field">
                <span>Статус статьи</span>
                <select
                  value={form.status}
                  onChange={(event) =>
                    set('status', event.target.value === 'draft' ? 'draft' : 'published')
                  }
                >
                  <option value="draft">Черновик — виден только редакции</option>
                  <option value="published">Опубликована — видна всем</option>
                </select>
              </label>
              <p className="field__hint">
                {form.status === 'draft'
                  ? 'Черновик не попадает в разделы, поиск и по прямой ссылке — его видит только редакция.'
                  : 'Опубликованная статья сразу появляется в разделе, поиске и по ссылке.'}
              </p>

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

              <div className="field">
                <span>Озвучка статьи</span>
                <AudioField src={form.audio} onChange={(value) => set('audio', value)} />
              </div>

              <fieldset className="editor__map">
                <legend>Интерактивная карта</legend>
                <label className="field">
                  <span>Координаты — широта, долгота</span>
                  <input
                    type="text"
                    value={form.coords}
                    placeholder="56.830074, 60.599284"
                    onChange={(event) => set('coords', event.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Подпись на карте</span>
                  <input type="text" value={form.mapTitle} placeholder="Алапаевск" onChange={(event) => set('mapTitle', event.target.value)} />
                </label>
                <p className="field__hint">
                  Скопируйте из Яндекс Карт: правая кнопка → «Что здесь?» — получится «56.830074, 60.599284».
                  {form.coords.trim() && !previewPoint ? ' Сейчас координаты не распознаны.' : ''}
                </p>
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
