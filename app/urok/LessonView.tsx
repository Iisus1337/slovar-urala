'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAccess } from '@/components/AccessProvider';
import { useAuth } from '@/components/AuthProvider';
import {
  lessonEditHref,
  lessonHref,
  subscribeLesson,
  type LessonDoc,
  type LessonItem,
} from '@/lib/lessons';

const KIND_LABEL: Record<LessonItem['kind'], string> = {
  article: 'Статья',
  exercise: 'Задание',
  quiz: 'Мини-тест',
};

const KIND_HINT: Record<LessonItem['kind'], string> = {
  article: 'Словарная статья',
  exercise: 'Интерактивное задание — откроется в новой вкладке',
  quiz: 'Мини-тест по карточкам тренажёра',
};

/** Страница урока: открывается по ссылке преподавателя, без входа. */
export default function LessonView() {
  const search = useSearchParams();
  const id = search.get('lesson')?.trim() ?? '';
  const { user } = useAuth();
  const { can } = useAccess();
  const [lesson, setLesson] = useState<LessonDoc | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'missing' | 'error'>(
    id ? 'loading' : 'idle',
  );
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!id) {
      setLesson(null);
      setStatus('idle');
      return;
    }
    setStatus('loading');
    return subscribeLesson(
      id,
      (next) => {
        setLesson(next);
        setStatus(next ? 'idle' : 'missing');
      },
      () => setStatus('error'),
    );
  }, [id]);

  if (!id) {
    return (
      <main className="lesson">
        <div className="container">
          <nav className="crumbs" aria-label="Хлебные крошки">
            <Link href="/">Главная</Link>
            <span className="crumbs__sep">/</span>
            <span>Урок</span>
          </nav>
          <div className="lesson__guest">
            <p className="eyebrow">Урок</p>
            <h1>Ссылка на урок не указана</h1>
            <p className="lesson__lead">
              Урок открывается по ссылке, которую прислал преподаватель, — вида
              /urok/?lesson=… По этой странице уроки не ищутся, у каждого свой адрес.
            </p>
            {can('create_lessons') ? (
              <div className="lesson__actions">
                <Link className="btn btn--accent" href="/urok/redaktor/?new=1">
                  Собрать урок
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </main>
    );
  }

  if (status === 'loading') {
    return (
      <main className="lesson">
        <div className="container">
          <p className="cabinet__loading">Загружаем урок…</p>
        </div>
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className="lesson">
        <div className="container">
          <div className="lesson__guest">
            <p className="eyebrow">Урок</p>
            <h1>Не удалось открыть урок</h1>
            <p className="lesson__lead">Нет связи с базой данных. Проверьте интернет и обновите страницу.</p>
            <div className="lesson__actions">
              <button type="button" className="btn btn--accent" onClick={() => window.location.reload()}>
                Обновить
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (status === 'missing' || !lesson) {
    return (
      <main className="lesson">
        <div className="container">
          <div className="lesson__guest">
            <p className="eyebrow">Урок</p>
            <h1>Урок не найден</h1>
            <p className="lesson__lead">
              Ссылка устарела или урок удалили. Попросите у преподавателя новую ссылку.
            </p>
            <div className="lesson__actions">
              <Link className="btn btn--outline" href="/">
                На главную
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const owner = Boolean(user && user.uid === lesson.ownerUid && can('create_lessons'));

  return (
    <main className="lesson">
      <header className="lesson__head">
        <div className="container">
          <nav className="crumbs" aria-label="Хлебные крошки">
            <Link href="/">Главная</Link>
            <span className="crumbs__sep">/</span>
            <span>Урок</span>
          </nav>
          <p className="eyebrow">Урок по словарю</p>
          <h1>{lesson.title}</h1>
          {lesson.description ? <p className="lesson__lead">{lesson.description}</p> : null}
          <p className="lesson__meta">
            <span>{lesson.items.length} материалов</span>
            <span>Собрано в конструкторе</span>
          </p>
        </div>
      </header>

      <div className="container">
        {lesson.items.length === 0 ? (
          <div className="lesson__guest">
            <h2>В уроке пока нет материалов</h2>
            <p className="lesson__lead">
              Преподаватель добавит статьи и задания в конструкторе — загляните по ссылке позже.
            </p>
          </div>
        ) : (
          <ol className="lesson__list">
            {lesson.items.map((item, index) => (
              <li key={`${item.kind}:${item.slug}`} className="lesson__item">
                <span className="lesson__num" aria-hidden>
                  {index + 1}
                </span>
                <div className="lesson__body">
                  <span className="lesson__kind">{KIND_LABEL[item.kind]}</span>
                  {item.kind === 'exercise' ? (
                    <a className="lesson__title" href={item.href} target="_blank" rel="noreferrer">
                      {item.title} ↗
                    </a>
                  ) : (
                    <Link className="lesson__title" href={item.href}>
                      {item.title}
                    </Link>
                  )}
                  <span className="lesson__hint">{KIND_HINT[item.kind]}</span>
                </div>
              </li>
            ))}
          </ol>
        )}

        {owner ? (
          <div className="lesson__owner">
            <p className="lesson__lead">
              Вы автор урока — можно поправить название, состав и порядок материалов.
            </p>
            <div className="lesson__actions">
              <Link className="btn btn--outline" href={lessonEditHref(id)}>
                Редактировать урок
              </Link>
            </div>
            <p className="lesson__share">
              Ссылка для учеников: <code>{`${origin}${lessonHref(id)}`}</code>
            </p>
          </div>
        ) : null}
      </div>
    </main>
  );
}
