'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAccess } from '@/components/AccessProvider';
import { useAuth } from '@/components/AuthProvider';
import FirebaseSetupNotice from '@/components/FirebaseSetupNotice';
import { articleHref, listArticlesOnce } from '@/lib/articles';
import {
  LESSON_ITEMS_MAX,
  deleteLesson,
  lessonErrorText,
  lessonHref,
  newDocId,
  saveLesson,
  subscribeLesson,
  subscribeMyLessons,
  subscribeMyQuizzes,
  validateLesson,
  type LessonDoc,
  type LessonItem,
  type LessonItemKind,
  type QuizDoc,
} from '@/lib/lessons';

type ArticleItem = { slug: string; title: string; section: string; isNew: boolean };
type ExerciseItem = { slug: string; title: string; descr: string; group: string; groupTitle: string };

const KIND_LABEL: Record<LessonItemKind, string> = {
  article: 'Статья',
  exercise: 'Задание',
  quiz: 'Мини-тест',
};

const norm = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Конструктор урока: название, описание и материалы в нужном порядке. */
export default function LessonEditor() {
  const search = useSearchParams();
  const idParam = search.get('lesson')?.trim() ?? '';
  const isNewParam = search.get('new') === '1';

  const { user, configured } = useAuth();
  const { ready: accessReady, can } = useAccess();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [items, setItems] = useState<LessonItem[]>([]);
  const [ownerUid, setOwnerUid] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [lessonId, setLessonId] = useState(idParam);
  const [status, setStatus] = useState<'ready' | 'loading' | 'missing' | 'error'>(
    idParam ? 'loading' : 'ready',
  );

  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<LessonItemKind>('article');
  const [index, setIndex] = useState<ArticleItem[]>([]);
  const [edited, setEdited] = useState<ArticleItem[]>([]);
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [quizzes, setQuizzes] = useState<(QuizDoc & { id: string })[]>([]);
  const [myLessons, setMyLessons] = useState<(LessonDoc & { id: string })[]>([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [copied, setCopied] = useState('');
  const [origin, setOrigin] = useState('');

  const filled = useRef('');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    fetch('/data/articles.json')
      .then((response) => (response.ok ? response.json() : []))
      .then((data: Omit<ArticleItem, 'isNew'>[]) =>
        setIndex(
          Array.isArray(data)
            ? data.map((item) => ({ ...item, isNew: Boolean((item as ArticleItem).isNew) }))
            : [],
        ),
      )
      .catch(() => setIndex([]));
  }, []);

  useEffect(() => {
    fetch('/data/exercises.json')
      .then((response) => (response.ok ? response.json() : []))
      .then((data: ExerciseItem[]) => setExercises(Array.isArray(data) ? data : []))
      .catch(() => setExercises([]));
  }, []);

  // Статьи, созданные в конструкторе, тоже можно поставить в урок.
  useEffect(() => {
    if (!user) return;
    let alive = true;
    listArticlesOnce()
      .then((list) => {
        if (!alive) return;
        setEdited(
          list.map((item) => ({
            slug: item.slug,
            title: item.title,
            section: item.section,
            isNew: Boolean(item.isNew),
          })),
        );
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user) {
      setQuizzes([]);
      setMyLessons([]);
      return;
    }
    const stopQuizzes = subscribeMyQuizzes(user.uid, setQuizzes, () => {});
    const stopLessons = subscribeMyLessons(user.uid, setMyLessons, () => {});
    return () => {
      stopQuizzes();
      stopLessons();
    };
  }, [user]);

  useEffect(() => {
    if (!lessonId) {
      setStatus('ready');
      return;
    }
    setStatus('loading');
    return subscribeLesson(
      lessonId,
      (lesson) => {
        if (!lesson) {
          if (filled.current !== lessonId) setStatus('missing');
          return;
        }
        if (filled.current === lessonId) return;
        filled.current = lessonId;
        setTitle(lesson.title);
        setDescription(lesson.description ?? '');
        setItems(lesson.items);
        setOwnerUid(lesson.ownerUid);
        setOwnerEmail(lesson.ownerEmail);
        setStatus('ready');
      },
      () => setStatus('error'),
    );
  }, [lessonId]);

  const articles = useMemo(() => {
    const map = new Map<string, ArticleItem>();
    for (const item of index) map.set(item.slug, item);
    for (const item of edited) map.set(item.slug, item);
    const q = norm(query.trim());
    return [...map.values()]
      .filter((item) => !q || norm(item.title).includes(q) || norm(item.slug).includes(q))
      .sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  }, [index, edited, query]);

  const filteredExercises = useMemo(() => {
    const q = norm(query.trim());
    return exercises
      .filter(
        (item) =>
          !q || norm(item.title).includes(q) || norm(item.descr).includes(q) || norm(item.slug).includes(q),
      )
      .slice(0, 24);
  }, [exercises, query]);

  const filteredQuizzes = useMemo(() => {
    const q = norm(query.trim());
    return quizzes.filter((item) => !q || norm(item.title).includes(q));
  }, [quizzes, query]);

  const addItem = (item: LessonItem) => {
    if (items.some((entry) => entry.kind === item.kind && entry.slug === item.slug)) {
      setError('Этот материал уже в уроке — порядок можно поменять стрелками.');
      return;
    }
    if (items.length >= LESSON_ITEMS_MAX) {
      setError(`В уроке не больше ${LESSON_ITEMS_MAX} материалов.`);
      return;
    }
    setError('');
    setItems((list) => [...list, item]);
  };

  const moveItem = (position: number, delta: number) => {
    setItems((list) => {
      const target = position + delta;
      if (target < 0 || target >= list.length) return list;
      const copy = [...list];
      [copy[position], copy[target]] = [copy[target], copy[position]];
      return copy;
    });
  };

  const removeItem = (position: number) => {
    setItems((list) => list.filter((_, index) => index !== position));
  };

  const onSave = async () => {
    if (!user) return;
    const problem = validateLesson({ title, items });
    if (problem) {
      setError(problem);
      setSaved('');
      return;
    }
    setBusy(true);
    setError('');
    setSaved('');
    setCopied('');
    try {
      const nextId = lessonId || newDocId('urok');
      await saveLesson(nextId, {
        title,
        description,
        items,
        ownerUid: ownerUid || user.uid,
        ownerEmail: ownerEmail || user.email || '',
      });
      setLessonId(nextId);
      filled.current = nextId;
      setOwnerUid(ownerUid || user.uid);
      setOwnerEmail(ownerEmail || user.email || '');
      setSaved('Урок сохранён. Ссылка для учеников готова.');
    } catch (caught) {
      setError(lessonErrorText(caught, 'Не удалось сохранить урок. Попробуйте ещё раз.'));
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async () => {
    if (!lessonId) return;
    if (!window.confirm('Удалить урок? Ссылка перестанет открываться.')) return;
    setBusy(true);
    setError('');
    try {
      await deleteLesson(lessonId);
      window.location.href = '/urok/redaktor/';
      return;
    } catch (caught) {
      setError(lessonErrorText(caught, 'Не удалось удалить урок.'));
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    if (!lessonId) return;
    try {
      await navigator.clipboard.writeText(`${origin}${lessonHref(lessonId)}`);
      setCopied('Ссылка скопирована — отправьте её ученикам.');
    } catch {
      setCopied('Браузер не дал скопировать — выделите ссылку и скопируйте вручную.');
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

  if (!user || !can('create_lessons')) {
    return (
      <main className="cabinet">
        <div className="container cabinet__container">
          <div className="auth__card cabinet__guest">
            <p className="eyebrow">Конструктор уроков</p>
            <h1>Доступ только для преподавателей</h1>
            <p className="auth__lead">
              Собирать уроки из статей, заданий и мини-тестов могут преподаватели и сотрудники
              редакции. Ученику урок открывается по ссылке.
            </p>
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

  const shareLink = lessonId ? `${origin}${lessonHref(lessonId)}` : '';

  return (
    <main className="cabinet">
      <div className="container cabinet__container">
        <nav className="crumbs" aria-label="Хлебные крошки">
          <Link href="/kabinet/">Кабинет</Link>
          <span className="crumbs__sep">/</span>
          <span>Конструктор уроков</span>
        </nav>

        <header className="cabinet__head">
          <div className="cabinet__identity">
            <p className="eyebrow">Преподавание</p>
            <h1>{lessonId ? 'Урок' : isNewParam || !lessonId ? 'Новый урок' : 'Урок'}</h1>
            <p className="cabinet__email">
              Соберите материалы в нужном порядке, сохраните и отправьте ученикам ссылку — без
              входа и регистрации.
            </p>
          </div>
          <div className="cabinet__head-actions">
            {lessonId ? (
              <a className="btn btn--outline" href={lessonHref(lessonId)} target="_blank" rel="noreferrer">
                Открыть урок ↗
              </a>
            ) : null}
            <button
              type="button"
              className="btn btn--accent"
              onClick={onSave}
              disabled={busy || status !== 'ready'}
            >
              {busy ? 'Сохраняем…' : 'Сохранить урок'}
            </button>
          </div>
        </header>

        {error ? <p className="form-note form-note--error">{error}</p> : null}
        {saved ? <p className="form-note form-note--ok">{saved}</p> : null}
        {copied ? <p className="form-note form-note--ok">{copied}</p> : null}
        {status === 'error' ? (
          <p className="form-note form-note--error">
            Нет связи с базой данных. Проверьте интернет и обновите страницу.
          </p>
        ) : null}
        {status === 'missing' ? (
          <div className="cabinet__empty">
            <h2>Урок не найден</h2>
            <p>Ссылка устарела или урок удалили. Начните новый — он сохранится с новым адресом.</p>
            <div className="cabinet__actions">
              <Link className="btn btn--accent" href="/urok/redaktor/?new=1">
                Новый урок
              </Link>
            </div>
          </div>
        ) : null}

        {status !== 'missing' ? (
          <>
            <section className="admin__card">
              <h2>Название и описание</h2>
              <label className="field">
                <span>Название урока</span>
                <input
                  type="text"
                  value={title}
                  maxLength={160}
                  placeholder="Например, «Минералы Урала: повторение»"
                  onChange={(event) => setTitle(event.target.value)}
                />
              </label>
              <label className="field">
                <span>Описание для учеников — необязательно</span>
                <textarea
                  value={description}
                  rows={3}
                  maxLength={800}
                  placeholder="Что повторить на уроке, на что обратить внимание"
                  onChange={(event) => setDescription(event.target.value)}
                />
              </label>
            </section>

            <section className="admin__card">
              <h2>Материалы урока</h2>
              {items.length === 0 ? (
                <p className="admin__lead">
                  Пока пусто. Добавьте статью, задание или мини-тест из списка ниже — порядок потом
                  можно поменять стрелками.
                </p>
              ) : (
                <ol className="lesson-edit__items">
                  {items.map((item, index) => (
                    <li key={`${item.kind}:${item.slug}`} className="lesson-edit__row">
                      <span className="lesson__kind">{KIND_LABEL[item.kind]}</span>
                      <span className="lesson-edit__title">{item.title}</span>
                      <span className="lesson-edit__actions">
                        <button
                          type="button"
                          onClick={() => moveItem(index, -1)}
                          disabled={index === 0}
                          aria-label={`Поднять «${item.title}» выше`}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(index, 1)}
                          disabled={index === items.length - 1}
                          aria-label={`Опустить «${item.title}» ниже`}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          aria-label={`Убрать «${item.title}» из урока`}
                        >
                          Убрать
                        </button>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              <p className="admin__lead">
                В уроке {items.length} из {LESSON_ITEMS_MAX} материалов. Тексты статей и задания не
                меняются — урок только ссылается на них.
              </p>
            </section>

            <section className="admin__card">
              <h2>Добавить материал</h2>
              <div className="tabs" role="tablist" aria-label="Тип материала">
                {(['article', 'exercise', 'quiz'] as LessonItemKind[]).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    role="tab"
                    aria-selected={tab === kind}
                    className={`tabs__btn${tab === kind ? ' is-active' : ''}`}
                    onClick={() => setTab(kind)}
                  >
                    {KIND_LABEL[kind]}
                  </button>
                ))}
              </div>

              <label className="field editor__search">
                <span>Поиск</span>
                <input
                  type="search"
                  value={query}
                  placeholder={
                    tab === 'article'
                      ? 'Название статьи — например, малахит'
                      : tab === 'exercise'
                        ? 'Название задания — например, причастия'
                        : 'Название теста'
                  }
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>

              {tab === 'article' ? (
                <ul className="lesson-edit__pick">
                  {articles.slice(0, 20).map((item) => (
                    <li key={item.slug}>
                      <button
                        type="button"
                        onClick={() =>
                          addItem({
                            kind: 'article',
                            slug: item.slug,
                            title: item.title,
                            href: articleHref(item.slug, item.isNew),
                          })
                        }
                      >
                        <span>{item.title}</span>
                        <em>{item.isNew ? 'создана в конструкторе' : `/${item.slug}/`}</em>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}

              {tab === 'exercise' ? (
                <ul className="lesson-edit__pick">
                  {filteredExercises.map((item) => (
                    <li key={item.slug}>
                      <button
                        type="button"
                        onClick={() =>
                          addItem({
                            kind: 'exercise',
                            slug: item.slug,
                            title: item.title,
                            href: `/exercises/${item.slug}.html`,
                          })
                        }
                      >
                        <span>{item.title}</span>
                        <em>{item.groupTitle}</em>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}

              {tab === 'quiz' ? (
                filteredQuizzes.length ? (
                  <ul className="lesson-edit__pick">
                    {filteredQuizzes.map((quiz) => (
                      <li key={quiz.id}>
                        <button
                          type="button"
                          onClick={() =>
                            addItem({
                              kind: 'quiz',
                              slug: quiz.id,
                              title: quiz.title,
                              href: `/test/?quiz=${encodeURIComponent(quiz.id)}`,
                            })
                          }
                        >
                          <span>{quiz.title}</span>
                          <em>{quiz.cardSlugs.length} слов</em>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="admin__lead">
                    Тестов пока нет.{' '}
                    <Link href="/test/redaktor/?new=1">Соберите мини-тест</Link> — он появится в
                    этом списке.
                  </p>
                )
              ) : null}

              {tab === 'article' && articles.length > 20 ? (
                <p className="browser__count">
                  Показаны первые 20 — уточните поиск, чтобы найти нужную статью.
                </p>
              ) : null}
            </section>

            {lessonId ? (
              <section className="admin__card">
                <h2>Ссылка для учеников</h2>
                <p className="admin__lead">
                  Отправьте ссылку ученикам — урок откроется без входа и регистрации. Ссылка не
                  появляется в поиске и списках сайта.
                </p>
                <p className="lesson__share">
                  <code>{shareLink || lessonHref(lessonId)}</code>
                </p>
                <div className="admin__actions">
                  <button type="button" className="btn btn--outline" onClick={copyLink}>
                    Скопировать ссылку
                  </button>
                  <button
                    type="button"
                    className="cabinet__remove"
                    onClick={onDelete}
                    disabled={busy}
                  >
                    Удалить урок
                  </button>
                </div>
              </section>
            ) : null}
          </>
        ) : null}

        <section className="admin__card">
          <h2>Мои уроки</h2>
          {myLessons.length === 0 ? (
            <p className="admin__lead">Сохранённых уроков пока нет.</p>
          ) : (
            <ul className="admin__list">
              {myLessons.map((lesson) => (
                <li key={lesson.id}>
                  <span>
                    {lesson.title}
                    <em className="admin__role">
                      {lesson.items.length} материалов
                      {lessonId === lesson.id ? ' · открыт' : ''}
                    </em>
                  </span>
                  <span className="admin__self">
                    <Link href={`/urok/redaktor/?lesson=${encodeURIComponent(lesson.id)}`}>
                      Редактировать
                    </Link>
                    {' · '}
                    <a href={lessonHref(lesson.id)} target="_blank" rel="noreferrer">
                      Открыть
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
