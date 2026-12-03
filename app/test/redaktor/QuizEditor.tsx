'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAccess } from '@/components/AccessProvider';
import { useAuth } from '@/components/AuthProvider';
import FirebaseSetupNotice from '@/components/FirebaseSetupNotice';
import {
  QUIZ_CARDS_MAX,
  QUIZ_CARDS_MIN,
  deleteQuiz,
  lessonErrorText,
  newDocId,
  quizHref,
  saveQuiz,
  subscribeMyQuizzes,
  subscribeQuiz,
  validateQuiz,
  type QuizCard,
  type QuizDoc,
} from '@/lib/lessons';

type TrainerCard = QuizCard & { section: string; sectionTitle: string };

const norm = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Конструктор мини-теста: название и слова, по которым строятся вопросы. */
export default function QuizEditor() {
  const search = useSearchParams();
  const idParam = search.get('quiz')?.trim() ?? '';
  const { user, configured } = useAuth();
  const { ready: accessReady, can } = useAccess();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [cardSlugs, setCardSlugs] = useState<string[]>([]);
  const [ownerUid, setOwnerUid] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [quizId, setQuizId] = useState(idParam);
  const [status, setStatus] = useState<'ready' | 'loading' | 'missing' | 'error'>(
    idParam ? 'loading' : 'ready',
  );

  const [cards, setCards] = useState<TrainerCard[]>([]);
  const [cardsFailed, setCardsFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [section, setSection] = useState('');
  const [myQuizzes, setMyQuizzes] = useState<(QuizDoc & { id: string })[]>([]);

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
    let alive = true;
    fetch('/data/trainer.json')
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('failed'))))
      .then((list: TrainerCard[]) => {
        if (!alive) return;
        setCards(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (alive) setCardsFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setMyQuizzes([]);
      return;
    }
    return subscribeMyQuizzes(user.uid, setMyQuizzes, () => {});
  }, [user]);

  useEffect(() => {
    if (!quizId) {
      setStatus('ready');
      return;
    }
    setStatus('loading');
    return subscribeQuiz(
      quizId,
      (quiz) => {
        if (!quiz) {
          if (filled.current !== quizId) setStatus('missing');
          return;
        }
        if (filled.current === quizId) {
          setStatus('ready');
          return;
        }
        filled.current = quizId;
        setTitle(quiz.title);
        setDescription(quiz.description ?? '');
        setCardSlugs(quiz.cardSlugs);
        setOwnerUid(quiz.ownerUid);
        setOwnerEmail(quiz.ownerEmail);
        setStatus('ready');
      },
      () => setStatus('error'),
    );
  }, [quizId]);

  const sections = useMemo(() => {
    const seen: { slug: string; title: string }[] = [];
    for (const card of cards) {
      if (!seen.some((item) => item.slug === card.section)) {
        seen.push({ slug: card.section, title: card.sectionTitle });
      }
    }
    return seen;
  }, [cards]);

  const filtered = useMemo(() => {
    const q = norm(query.trim());
    return cards
      .filter((card) => !section || card.section === section)
      .filter(
        (card) =>
          !q ||
          norm(card.title).includes(q) ||
          norm(card.subtitle).includes(q) ||
          norm(card.excerpt).includes(q),
      )
      .slice(0, 60);
  }, [cards, section, query]);

  const selected = useMemo(() => {
    const bySlug = new Map(cards.map((card) => [card.slug, card]));
    return cardSlugs
      .map((slug) => bySlug.get(slug))
      .filter((card): card is TrainerCard => Boolean(card));
  }, [cards, cardSlugs]);

  const toggle = (slug: string) => {
    setError('');
    if (cardSlugs.includes(slug)) {
      setCardSlugs((list) => list.filter((item) => item !== slug));
      return;
    }
    if (cardSlugs.length >= QUIZ_CARDS_MAX) {
      setError(`В тесте не больше ${QUIZ_CARDS_MAX} слов.`);
      return;
    }
    setCardSlugs((list) => [...list, slug]);
  };

  const onSave = async () => {
    if (!user) return;
    const problem = validateQuiz({ title, cardSlugs });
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
      const nextId = quizId || newDocId('test');
      await saveQuiz(nextId, {
        title,
        description,
        cardSlugs,
        ownerUid: ownerUid || user.uid,
        ownerEmail: ownerEmail || user.email || '',
      });
      setQuizId(nextId);
      filled.current = nextId;
      setOwnerUid(ownerUid || user.uid);
      setOwnerEmail(ownerEmail || user.email || '');
      setSaved('Тест сохранён. Ссылка для учеников готова.');
    } catch (caught) {
      setError(lessonErrorText(caught, 'Не удалось сохранить тест. Попробуйте ещё раз.'));
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async () => {
    if (!quizId) return;
    if (!window.confirm('Удалить тест? Ссылка перестанет открываться.')) return;
    setBusy(true);
    setError('');
    try {
      await deleteQuiz(quizId);
      window.location.href = '/test/redaktor/';
      return;
    } catch (caught) {
      setError(lessonErrorText(caught, 'Не удалось удалить тест.'));
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    if (!quizId) return;
    try {
      await navigator.clipboard.writeText(`${origin}${quizHref(quizId)}`);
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

  if (!user || !can('create_quizzes')) {
    return (
      <main className="cabinet">
        <div className="container cabinet__container">
          <div className="auth__card cabinet__guest">
            <p className="eyebrow">Конструктор тестов</p>
            <h1>Доступ только для преподавателей</h1>
            <p className="auth__lead">
              Мини-тесты по карточкам словаря собирают преподаватели и сотрудники редакции.
              Ученику тест открывается по ссылке.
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

  const shareLink = quizId ? `${origin}${quizHref(quizId)}` : '';

  return (
    <main className="cabinet">
      <div className="container cabinet__container">
        <nav className="crumbs" aria-label="Хлебные крошки">
          <Link href="/kabinet/">Кабинет</Link>
          <span className="crumbs__sep">/</span>
          <span>Конструктор тестов</span>
        </nav>

        <header className="cabinet__head">
          <div className="cabinet__identity">
            <p className="eyebrow">Преподавание</p>
            <h1>{quizId ? 'Мини-тест' : 'Новый мини-тест'}</h1>
            <p className="cabinet__email">
              Выберите слова — в вопросах нужно узнать начало их статей. Тексты статей остаются
              дословными.
            </p>
          </div>
          <div className="cabinet__head-actions">
            {quizId ? (
              <a className="btn btn--outline" href={quizHref(quizId)} target="_blank" rel="noreferrer">
                Открыть тест ↗
              </a>
            ) : null}
            <button
              type="button"
              className="btn btn--accent"
              onClick={onSave}
              disabled={busy || status !== 'ready'}
            >
              {busy ? 'Сохраняем…' : 'Сохранить тест'}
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
            <h2>Тест не найден</h2>
            <p>Ссылка устарела или тест удалили. Начните новый — он сохранится с новым адресом.</p>
            <div className="cabinet__actions">
              <Link className="btn btn--accent" href="/test/redaktor/?new=1">
                Новый тест
              </Link>
            </div>
          </div>
        ) : null}

        {status !== 'missing' ? (
          <>
            <section className="admin__card">
              <h2>Название и описание</h2>
              <label className="field">
                <span>Название теста</span>
                <input
                  type="text"
                  value={title}
                  maxLength={160}
                  placeholder="Например, «Минералы: узнай статью»"
                  onChange={(event) => setTitle(event.target.value)}
                />
              </label>
              <label className="field">
                <span>Описание для учеников — необязательно</span>
                <textarea
                  value={description}
                  rows={3}
                  maxLength={800}
                  placeholder="Что проверяет тест и сколько в нём вопросов"
                  onChange={(event) => setDescription(event.target.value)}
                />
              </label>
            </section>

            <section className="admin__card">
              <h2>Слова теста</h2>
              <p className="admin__lead">
                Выбрано {cardSlugs.length} слов из {cards.length}. Для четырёх вариантов
                ответа в вопросе выберите не меньше четырёх слов; минимум для теста —
                {' '}{QUIZ_CARDS_MIN}.
              </p>

              {selected.length ? (
                <ul className="quiz-edit__selected">
                  {selected.map((card) => (
                    <li key={card.slug}>
                      <span>{card.title}</span>
                      <button
                        type="button"
                        onClick={() => toggle(card.slug)}
                        aria-label={`Убрать «${card.title}» из теста`}
                      >
                        Убрать
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="admin__lead">Пока ни одного слова — отметьте их в списке ниже.</p>
              )}

              {cardsFailed ? (
                <p className="form-note form-note--error">
                  Словарь тренажёра не загрузился. Обновите страницу.
                </p>
              ) : cards.length === 0 ? (
                <p className="cabinet__loading">Загружаем словарь…</p>
              ) : (
                <>
                  <label className="field editor__search">
                    <span>Поиск по словам</span>
                    <input
                      type="search"
                      value={query}
                      placeholder="Например, малахит или минерал"
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </label>

                  <div className="trainer__chips" role="group" aria-label="Разделы словаря">
                    <button
                      type="button"
                      className={section === '' ? 'trainer__chip is-active' : 'trainer__chip'}
                      onClick={() => setSection('')}
                    >
                      Все
                    </button>
                    {sections.map((item) => (
                      <button
                        key={item.slug}
                        type="button"
                        className={section === item.slug ? 'trainer__chip is-active' : 'trainer__chip'}
                        onClick={() => setSection(section === item.slug ? '' : item.slug)}
                      >
                        {item.title}
                      </button>
                    ))}
                  </div>

                  <ul className="quiz-edit__cards">
                    {filtered.map((card) => (
                      <li key={card.slug}>
                        <label className="quiz-edit__card">
                          <input
                            type="checkbox"
                            checked={cardSlugs.includes(card.slug)}
                            onChange={() => toggle(card.slug)}
                          />
                          <span className="quiz-edit__word">{card.title}</span>
                          <span className="quiz-edit__meta">{card.sectionTitle}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                  {filtered.length === 60 ? (
                    <p className="browser__count">
                      Показаны первые 60 — уточните поиск или выберите раздел.
                    </p>
                  ) : null}
                </>
              )}
            </section>

            {quizId ? (
              <section className="admin__card">
                <h2>Ссылка для учеников</h2>
                <p className="admin__lead">
                  Отправьте ссылку ученикам — тест откроется без входа и регистрации. Результат
                  показывается сразу после последнего вопроса.
                </p>
                <p className="lesson__share">
                  <code>{shareLink || quizHref(quizId)}</code>
                </p>
                <div className="admin__actions">
                  <button type="button" className="btn btn--outline" onClick={copyLink}>
                    Скопировать ссылку
                  </button>
                  <button type="button" className="cabinet__remove" onClick={onDelete} disabled={busy}>
                    Удалить тест
                  </button>
                </div>
              </section>
            ) : null}
          </>
        ) : null}

        <section className="admin__card">
          <h2>Мои тесты</h2>
          {myQuizzes.length === 0 ? (
            <p className="admin__lead">Сохранённых тестов пока нет.</p>
          ) : (
            <ul className="admin__list">
              {myQuizzes.map((quiz) => (
                <li key={quiz.id}>
                  <span>
                    {quiz.title}
                    <em className="admin__role">
                      {quiz.cardSlugs.length} слов
                      {quizId === quiz.id ? ' · открыт' : ''}
                    </em>
                  </span>
                  <span className="admin__self">
                    <Link href={`/test/redaktor/?quiz=${encodeURIComponent(quiz.id)}`}>
                      Редактировать
                    </Link>
                    {' · '}
                    <a href={quizHref(quiz.id)} target="_blank" rel="noreferrer">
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
