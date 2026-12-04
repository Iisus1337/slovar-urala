'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAccess } from '@/components/AccessProvider';
import { useAuth } from '@/components/AuthProvider';
import type { Section } from '@/lib/content';

export default function MobileNav({ sections }: { sections: Section[] }) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const { can } = useAccess();

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={`burger${open ? ' is-open' : ''}`}
        aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span />
        <span />
        <span />
      </button>

      {open && (
        <div className="mobile-menu">
          <nav>
            <Link href="/" onClick={() => setOpen(false)}>
              Главная
            </Link>
            <Link href="/karta/" onClick={() => setOpen(false)}>
              Карта Урала
            </Link>
            <Link href="/trenazher/" onClick={() => setOpen(false)}>
              Мой словарь и тренажёр
            </Link>
            <Link href="/slovoli/" onClick={() => setOpen(false)}>
              Уральское Словоли
            </Link>
            <p className="mobile-menu__label">Разделы</p>
            {sections.map((s) => (
              <Link key={s.slug} href={`/${s.slug}/`} onClick={() => setOpen(false)}>
                {s.title}
              </Link>
            ))}
            <p className="mobile-menu__label">Материалы</p>
            <Link href="/predislovie/" onClick={() => setOpen(false)}>
              Предисловие
            </Link>
            <Link href="/kak-polzovatca-slovar/" onClick={() => setOpen(false)}>
              Как пользоваться словарём
            </Link>
            <Link href="/spisok-sokr/" onClick={() => setOpen(false)}>
              Список сокращений
            </Link>
            <Link href="/grammatica/" onClick={() => setOpen(false)}>
              Задания
            </Link>
            {can('create_lessons') ? (
              <Link href="/urok/redaktor/" onClick={() => setOpen(false)}>
                Конструктор уроков
              </Link>
            ) : null}
            {can('create_quizzes') ? (
              <Link href="/test/redaktor/" onClick={() => setOpen(false)}>
                Конструктор тестов
              </Link>
            ) : null}
            <Link href="/poisk/" onClick={() => setOpen(false)}>
              Поиск
            </Link>
            <Link href={user ? '/kabinet/' : '/vhod/'} onClick={() => setOpen(false)}>
              {user ? 'Личный кабинет' : 'Войти в аккаунт'}
            </Link>
          </nav>
        </div>
      )}
    </>
  );
}
