'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';

/**
 * Ссылка на личный кабинет в шапке: пока гость — «Войти», после входа —
 * инициал пользователя и подпись «Кабинет».
 */
export default function AccountNav() {
  const { user, ready } = useAuth();
  const pathname = usePathname();

  const initial = (user?.displayName || user?.email || '?').trim().charAt(0).toUpperCase();
  const active = pathname?.startsWith('/kabinet') || pathname?.startsWith('/vhod');

  if (!ready) {
    return <span className="nav__account nav__account--ghost" aria-hidden />;
  }

  if (user) {
    return (
      <Link
        href="/kabinet/"
        className={`nav__account${active ? ' is-active' : ''}`}
        title={user.email ?? 'Личный кабинет'}
      >
        <span className="nav__avatar" aria-hidden>
          {initial}
        </span>
        <span className="nav__account-label">Кабинет</span>
      </Link>
    );
  }

  return (
    <Link href="/vhod/" className={`nav__account nav__account--ghost${active ? ' is-active' : ''}`}>
      Войти
    </Link>
  );
}
