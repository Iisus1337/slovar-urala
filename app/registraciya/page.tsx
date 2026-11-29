import type { Metadata } from 'next';
import SignUpView from './SignUpView';

export const metadata: Metadata = {
  title: 'Регистрация',
  description: 'Регистрация в личном кабинете «Словаря Урала»: избранные статьи и пройденные задания.',
};

export default function SignUpPage() {
  return <SignUpView />;
}
