'use client';

import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { firebaseAuth, firebaseConfigured } from '@/lib/firebase';

type AuthState = {
  user: User | null;
  ready: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

const MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'Проверьте, пожалуйста, адрес электронной почты.',
  'auth/missing-password': 'Введите пароль.',
  'auth/user-not-found': 'Аккаунт с такой почтой не найден.',
  'auth/wrong-password': 'Неверный пароль.',
  'auth/invalid-credential': 'Почта или пароль указаны неверно.',
  'auth/invalid-login-credentials': 'Почта или пароль указаны неверно.',
  'auth/email-already-in-use': 'Такая почта уже зарегистрирована — попробуйте войти.',
  'auth/weak-password': 'Пароль слишком короткий: нужно минимум 6 символов.',
  'auth/too-many-requests': 'Слишком много попыток. Попробуйте позже.',
  'auth/network-request-failed': 'Нет связи с сервером. Проверьте интернет и повторите.',
  'auth/operation-not-allowed': 'Вход по почте и паролю отключён в настройках Firebase.',
  'auth/unauthorized-domain': 'Домен сайта не добавлен в список разрешённых в Firebase.',
};

export function authErrorText(error: unknown): string {
  const code = (error as { code?: string })?.code ?? '';
  return MESSAGES[code] ?? 'Не удалось выполнить действие. Попробуйте ещё раз.';
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const auth = firebaseAuth();
    if (!auth) {
      setReady(true);
      return;
    }
    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setReady(true);
    });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const auth = firebaseAuth();
    if (!auth) throw new Error('Firebase не настроен');
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const auth = firebaseAuth();
    if (!auth) throw new Error('Firebase не настроен');
    const credentials = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) await updateProfile(credentials.user, { displayName: name.trim() });
  }, []);

  const signOutUser = useCallback(async () => {
    const auth = firebaseAuth();
    if (!auth) return;
    await firebaseSignOut(auth);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const auth = firebaseAuth();
    if (!auth) throw new Error('Firebase не настроен');
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      ready,
      configured: firebaseConfigured,
      signIn,
      signUp,
      signOutUser,
      resetPassword,
    }),
    [user, ready, signIn, signUp, signOutUser, resetPassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth должен использоваться внутри AuthProvider');
  return context;
}
