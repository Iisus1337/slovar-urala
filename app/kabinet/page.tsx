import type { Metadata } from 'next';
import CabinetView from './CabinetView';

export const metadata: Metadata = {
  title: 'Личный кабинет',
  description: 'Пройденные интерактивные задания и избранные статьи словаря.',
  robots: { index: false, follow: false },
};

export default function CabinetPage() {
  return <CabinetView />;
}
