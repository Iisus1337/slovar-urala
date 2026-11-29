'use client';

import Link from 'next/link';
import { useState } from 'react';
import { authErrorText, useAuth } from '@/components/AuthProvider';
import FirebaseSetupNotice from '@/components/FirebaseSetupNotice';

export default function SignInView() {
  const { user, ready, configured, signIn, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (!configured) {
    return (
      <main className="auth">
        <div className="container auth__container">
          <FirebaseSetupNotice />
        </div>
      </main>
    );
  }

  if (ready && user) {
    return (
      <main className="auth">
        <div className="container auth__container">
          <div className="auth__card">
            <p className="eyebrow">Готово</p>
            <h1>Вы уже вошли</h1>
            <p className="auth__lead">Аккаунт {user.email} активен — можно перейти в личный кабинет.</p>
            <Link className="btn btn--accent" href="/kabinet/">
              Открыть кабинет
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await signIn(email, password);
    } catch (err) {
      setError(authErrorText(err));
    } finally {
      setBusy(false);
    }
  };

  const onReset = async () => {
    if (!email.trim()) {
      setError('Сначала укажите почту, на которую зарегистрирован аккаунт.');
      return;
    }
    try {
      await resetPassword(email);
      setNotice('Письмо со ссылкой для восстановления пароля отправлено.');
      setError('');
    } catch (err) {
      setError(authErrorText(err));
    }
  };

  return (
    <main className="auth">
      <div className="container auth__container">
        <div className="auth__card">
          <p className="eyebrow">Личный кабинет</p>
          <h1>Вход в аккаунт</h1>
          <p className="auth__lead">
            Войдите, чтобы сохранять статьи в избранное и отмечать пройденные задания.
          </p>

          <form className="auth__form" onSubmit={onSubmit}>
            <label className="field">
              <span>Электронная почта</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.ru"
              />
            </label>

            <label className="field">
              <span>Пароль</span>
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Минимум 6 символов"
              />
            </label>

            {error && <p className="form-note form-note--error">{error}</p>}
            {notice && <p className="form-note form-note--ok">{notice}</p>}

            <button type="submit" className="btn btn--accent auth__submit" disabled={busy}>
              {busy ? 'Входим…' : 'Войти'}
            </button>
          </form>

          <div className="auth__links">
            <button type="button" className="auth__text-btn" onClick={onReset}>
              Забыли пароль?
            </button>
            <Link href="/registraciya/">Зарегистрироваться</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
