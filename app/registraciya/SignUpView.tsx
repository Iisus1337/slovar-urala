'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { authErrorText, useAuth } from '@/components/AuthProvider';
import FirebaseSetupNotice from '@/components/FirebaseSetupNotice';

export default function SignUpView() {
  const { user, ready, configured, signUp } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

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
            <p className="auth__lead">Аккаунт {user.email} активен.</p>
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
    if (password !== repeat) {
      setError('Пароли не совпадают.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await signUp(name, email, password);
      router.push('/kabinet/');
    } catch (err) {
      setError(authErrorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth">
      <div className="container auth__container">
        <div className="auth__card">
          <p className="eyebrow">Личный кабинет</p>
          <h1>Регистрация</h1>
          <p className="auth__lead">
            Аккаунт нужен, чтобы собирать избранные статьи и вести список пройденных заданий — на любом
            устройстве.
          </p>

          <form className="auth__form" onSubmit={onSubmit}>
            <label className="field">
              <span>Как к вам обращаться</span>
              <input
                type="text"
                name="name"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Имя и фамилия"
              />
            </label>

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

            <div className="auth__row">
              <label className="field">
                <span>Пароль</span>
                <input
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Минимум 6 символов"
                />
              </label>

              <label className="field">
                <span>Повторите пароль</span>
                <input
                  type="password"
                  name="repeat"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={repeat}
                  onChange={(event) => setRepeat(event.target.value)}
                  placeholder="Ещё раз"
                />
              </label>
            </div>

            {error && <p className="form-note form-note--error">{error}</p>}

            <button type="submit" className="btn btn--accent auth__submit" disabled={busy}>
              {busy ? 'Создаём аккаунт…' : 'Зарегистрироваться'}
            </button>
          </form>

          <div className="auth__links">
            <span>Уже есть аккаунт?</span>
            <Link href="/vhod/">Войти</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
