'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import FirebaseSetupNotice from '@/components/FirebaseSetupNotice';
import { articleHref, listArticlesOnce, type ArticleDoc } from '@/lib/articles';
import { ensureRole, type Role } from '@/lib/roles';

type IndexItem = { slug: string; title: string; section: string };

const norm = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export default function RedactionView() {
  const { user, ready, configured } = useAuth();
  const [role, setRole] = useState<Role | null>(null);
  const [roleReady, setRoleReady] = useState(false);
  const [index, setIndex] = useState<IndexItem[]>([]);
  const [edited, setEdited] = useState<ArticleDoc[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/data/articles.json')
      .then((response) => (response.ok ? response.json() : []))
      .then((data: IndexItem[]) => setIndex(Array.isArray(data) ? data : []))
      .catch(() => setIndex([]));
  }, []);

  useEffect(() => {
    if (!user) {
      setRole(null);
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
    listArticlesOnce()
      .then((items) => {
        if (alive) setEdited(items);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user, ready]);

  const allowed = role === 'admin' || role === 'editor';

  const items = useMemo(() => {
    const map = new Map<string, { slug: string; title: string; section: string; isNew: boolean }>();
    for (const item of index) map.set(item.slug, { ...item, isNew: false });
    for (const item of edited) {
      map.set(item.slug, { slug: item.slug, title: item.title, section: item.section, isNew: Boolean(item.isNew) });
    }
    const q = norm(query.trim());
    return [...map.values()]
      .filter((item) => !q || norm(item.title).includes(q) || norm(item.slug).includes(q))
      .sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  }, [index, edited, query]);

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
            <p className="eyebrow">Редакция</p>
            <h1>Доступ только для контент-менеджеров</h1>
            <p className="auth__lead">
              Добавлять и редактировать статьи словаря могут только сотрудники редакции. Войдите под своей учётной
              записью — администратор выдаёт доступ в личном кабинете.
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

  return (
    <main className="cabinet">
      <div className="container cabinet__container">
        <header className="cabinet__head">
          <div className="cabinet__identity">
            <p className="eyebrow">Редакция словаря</p>
            <h1>Статьи</h1>
            <p className="cabinet__email">
              Всего в словаре: {index.length}
              {edited.length ? ` · изменено в конструкторе: ${edited.length}` : ''}
            </p>
          </div>
          <Link className="btn btn--accent" href="/redakciya/redaktor/?new=1">
            Новая статья
          </Link>
        </header>

        <label className="field editor__search">
          <span>Поиск по названию</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Например, малахит" />
        </label>

        {error ? <p className="form-note form-note--error">{error}</p> : null}

        <p className="browser__count">Найдено: {items.length}</p>

        <ul className="cabinet__list">
          {items.slice(0, 200).map((item) => (
            <li key={item.slug} className="cabinet__item">
              <Link className="cabinet__item-main" href={`/redakciya/redaktor/?slug=${encodeURIComponent(item.slug)}`}>
                <span className="cabinet__item-title">{item.title}</span>
                <span className="cabinet__item-meta">
                  /{item.slug}/ · {item.isNew ? 'создана в конструкторе' : 'из файлов сайта'}
                </span>
              </Link>
              <a className="cabinet__remove" href={articleHref(item.slug, item.isNew)}>
                Открыть
              </a>
            </li>
          ))}
        </ul>

        {items.length > 200 ? (
          <p className="browser__count">Показаны первые 200 — уточните поиск, чтобы найти нужную статью.</p>
        ) : null}

        {items.length === 0 ? (
          <div className="cabinet__empty">
            <h2>Ничего не найдено</h2>
            <p>Проверьте написание или создайте новую статью.</p>
          </div>
        ) : null}
      </div>
    </main>
  );
}
