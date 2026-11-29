import type { Metadata } from 'next';
import SignInView from './SignInView';

export const metadata: Metadata = {
  title: 'Вход в аккаунт',
  description: 'Вход в личный кабинет «Словаря Урала»: избранные статьи и пройденные задания.',
};

export default function SignInPage() {
  return <SignInView />;
}
