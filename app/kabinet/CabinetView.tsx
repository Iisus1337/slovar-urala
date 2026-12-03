'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import AdminPanel from '@/components/AdminPanel';
import { useAccess } from '@/components/AccessProvider';
import { useAuth } from '@/components/AuthProvider';
import FirebaseSetupNotice from '@/components/FirebaseSetupNotice';
import {
  subscribeFavorites,
  subscribeProgress,
  toggleCompleted,
  toggleFavorite,
  type FavoriteItem,
  type ProgressItem,
} from '@/lib/userdata';

type Tab = 'progress' | 'favorites' | 'admin';

const dateFormatter = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

function formatDate(timestamp: number) {
  if (!timestamp) return '';
  return dateFormatter.format(new Date(timestamp));
}

export default function CabinetView() {
  const { user, ready, configured, signOutUser } = useAuth();
  const { can, profile } = useAccess();
  const [tab, setTab] = useState<Tab>('progress');
  const [progress, setProgress] = useState<ProgressItem[]>([]);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      setProgress([]);
      setFavorites([]);
      return;
    }
    const stopProgress = subscribeProgress(user.uid, setProgress, setError);
    const stopFavorites = subscribeFavorites(user.uid, setFavorites, setError);
    return () => {
      stopProgress();
      stopFavorites();
    };
  }, [user]);

  const name = useMemo(() => {
    if (!user) return '';
    return user.displayName?.trim() || user.email?.split('@')[0] || 'Читатель';
  }, [user]);

  const initial = name.trim().charAt(0).toUpperCase() || 'Ч';

  if (!configured) {
    return (
      <main className="cabinet">
        <div className="container cabinet__container">
          <FirebaseSetupNotice />
        </div>
      </main>
    );
  }

  if (!ready) {
    return (
      <main className="cabinet">
        <div className="container cabinet__container">
          <p className="cabinet__loading">Загружаем кабинет…</p>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="cabinet">
        <div className="container cabinet__container">
          <div className="auth__card cabinet__guest">
            <p className="eyebrow">Личный кабинет</p>
            <h1>Войдите в аккаунт</h1>
            <p className="auth__lead">
              В кабинете собраны пройденные задания и избранные статьи. Войдите или создайте аккаунт — прогресс
              сохранится и на телефоне, и на компьютере.
            </p>
            <div className="cabinet__actions">
              <Link className="btn btn--accent" href="/vhod/">
                Войти
              </Link>
              <Link className="btn btn--outline" href="/registraciya/">
                Зарегистрироваться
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
        <header className="cabinet__head">
          <span className="cabinet__avatar" aria-hidden>
            {initial}
          </span>
          <div className="cabinet__identity">
            <p className="eyebrow">Личный кабинет</p>
            <h1>{name}</h1>
            <p className="cabinet__email">{user.email}</p>
            <p className="cabinet__uid">ID аккаунта: {user.uid}</p>
          </div>
          <div className="cabinet__head-actions">
            {can('create_lessons') ? (
              <Link className="btn btn--outline" href="/urok/redaktor/?new=1">
                Конструктор уроков
              </Link>
            ) : null}
            {can('create_quizzes') ? (
              <Link className="btn btn--outline" href="/test/redaktor/?new=1">
                Конструктор тестов
              </Link>
            ) : null}
            {can('edit_articles') ? (
              <Link className="btn btn--accent" href="/redakciya/">
                Редакция словаря
              </Link>
            ) : null}
            <button type="button" className="btn btn--outline cabinet__signout" onClick={() => signOutUser()}>
              Выйти
            </button>
          </div>
        </header>

        <div className="cabinet__stats">
          <div className="stat">
            <span className="stat__value">{progress.length}</span>
            <span className="stat__label">заданий пройдено</span>
          </div>
          <div className="stat">
            <span className="stat__value">{favorites.length}</span>
            <span className="stat__label">статей в избранном</span>
          </div>
          <div className="stat">
            <span className="stat__value">{profile?.streak.current ?? 0}</span>
            <span className="stat__label">дней подряд</span>
          </div>
          <div className="stat stat--wide">
            <span className="stat__label">
              Избранное и прогресс хранятся в облаке и доступны на любом устройстве.
            </span>
          </div>
        </div>

        <div className="tabs" role="tablist" aria-label="Разделы кабинета">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'progress'}
            className={`tabs__btn${tab === 'progress' ? ' is-active' : ''}`}
            onClick={() => setTab('progress')}
          >
            Пройденные задания
            <span className="tabs__count">{progress.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'favorites'}
            className={`tabs__btn${tab === 'favorites' ? ' is-active' : ''}`}
            onClick={() => setTab('favorites')}
          >
            Избранное
            <span className="tabs__count">{favorites.length}</span>
          </button>
          {can('manage_roles') ? (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'admin'}
              className={`tabs__btn${tab === 'admin' ? ' is-active' : ''}`}
              onClick={() => setTab('admin')}
            >
              Управление
            </button>
          ) : null}
        </div>

        {error && <p className="form-note form-note--error">{error}</p>}

        {tab === 'progress' &&
          (progress.length === 0 ? (
            <div className="cabinet__empty">
              <h2>Пока ни одного задания</h2>
              <p>
                Откройте любое интерактивное задание и нажмите «Отметить как пройденное» — оно появится здесь.
              </p>
              <div className="cabinet__actions">
                <Link className="btn btn--accent" href="/grammatica/">
                  Задания по грамматике
                </Link>
                <Link className="btn btn--outline" href="/leksika/">
                  Задания по лексике
                </Link>
              </div>
            </div>
          ) : (
            <ul className="cabinet__list">
              {progress.map((item) => (
                <li key={item.slug} className="cabinet__item">
                  <Link href={`/${item.slug}/`} className="cabinet__item-main">
                    <span className="cabinet__item-title">{item.title}</span>
                    <span className="cabinet__item-meta">
                      {item.group} · {formatDate(item.completedAt)}
                    </span>
                  </Link>
                  <button
                    type="button"
                    className="cabinet__remove"
                    onClick={() =>
                      toggleCompleted(user.uid, {
                        slug: item.slug,
                        title: item.title,
                        group: item.group,
                        groupHref: item.groupHref,
                      })
                    }
                  >
                    Убрать
                  </button>
                </li>
              ))}
            </ul>
          ))}

        {tab === 'favorites' &&
          (favorites.length === 0 ? (
            <div className="cabinet__empty">
              <h2>Избранное пустое</h2>
              <p>Нажмите «☆ В избранное» на странице словарной статьи — она сохранится здесь.</p>
              <div className="cabinet__actions">
                <Link className="btn btn--accent" href="/poisk/">
                  Найти статью
                </Link>
              </div>
            </div>
          ) : (
            <ul className="cabinet__list">
              {favorites.map((item) => (
                <li key={item.slug} className="cabinet__item">
                  <Link href={`/${item.slug}/`} className="cabinet__item-main">
                    <span className="cabinet__item-title">{item.title}</span>
                    <span className="cabinet__item-meta">
                      {item.section ?? 'Словарь'} · сохранено {formatDate(item.addedAt)}
                    </span>
                  </Link>
                  <button
                    type="button"
                    className="cabinet__remove"
                    onClick={() =>
                      toggleFavorite(user.uid, {
                        slug: item.slug,
                        title: item.title,
                        section: item.section,
                        sectionHref: item.sectionHref,
                      })
                    }
                  >
                    Убрать
                  </button>
                </li>
              ))}
            </ul>
          ))}

        {tab === 'admin' && can('manage_roles') ? <AdminPanel uid={user.uid} email={user.email ?? ''} /> : null}
      </div>
    </main>
  );
}
