import type { Metadata } from 'next';
import RedactionView from './RedactionView';

export const metadata: Metadata = {
  title: 'Редакция словаря',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <RedactionView />;
}
