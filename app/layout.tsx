import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Inter, PT_Serif } from 'next/font/google';
import AccessProvider from '@/components/AccessProvider';
import AccountNav from '@/components/AccountNav';
import AuthProvider from '@/components/AuthProvider';
import MobileNav from '@/components/MobileNav';
import PwaSetup from '@/components/PwaSetup';
import ScrollDock from '@/components/ScrollDock';
import ThemeToggle from '@/components/ThemeToggle';
import UserDataSync from '@/components/UserDataSync';
import { getSections } from '@/lib/content';
import './globals.css';

const serif = PT_Serif({
  subsets: ['cyrillic', 'latin'],
  weight: ['400', '700'],
  variable: '--font-pt-serif',
  display: 'swap',
});

const sans = Inter({
  subsets: ['cyrillic', 'latin'],
  variable: '--font-inter',
  display: 'swap',
});

const description =
  'Лингворегионоведческий словарь Урала: лексика, отражающая историю, культуру, географию, природу и промышленность Уральского региона.';

export const metadata: Metadata = {
  metadataBase: new URL('https://slovar-urala.ru'),
  title: {
    default: 'Словарь Урала — лингворегионоведческий словарь',
    template: '%s — Словарь Урала',
  },
  description,
  openGraph: {
    type: 'website',
    siteName: 'Словарь Урала',
    title: 'Словарь Урала',
    description,
    locale: 'ru_RU',
  },
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    title: 'Словарь Урала',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f4ee' },
    { media: '(prefers-color-scheme: dark)', color: '#0e1512' },
  ],
};

/** Тему выставляем до первой отрисовки, чтобы не было вспышки светлого фона. */
const themeScript = `(function(){try{var t=localStorage.getItem('slovar-urala:theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.setAttribute('data-theme',d?'dark':'light');}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const sections = getSections();

  return (
    <html lang="ru" className={`${serif.variable} ${sans.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <AuthProvider>
          <AccessProvider>
          <UserDataSync />
          <header className="site-header">
          <div className="container site-header__inner">
            <Link href="/" className="brand" aria-label="Словарь Урала — на главную">
              <span className="brand__mark" aria-hidden>
                У
              </span>
              <span className="brand__text">
                <span className="brand__title">Словарь Урала</span>
                <span className="brand__sub">Лингворегионоведческий словарь</span>
              </span>
            </Link>

            <nav className="nav" aria-label="Основная навигация">
              <Link href="/#sections" className="nav__link">
                Разделы
              </Link>
              <Link href="/predislovie/" className="nav__link">
                Предисловие
              </Link>
              <Link href="/grammatica/" className="nav__link">
                Задания
              </Link>
              <Link href="/karta/" className="nav__link">
                Карта
              </Link>
              <Link href="/trenazher/" className="nav__link">
                Тренажёр
              </Link>
              <Link href="/slovoli/" className="nav__link">
                Словоли
              </Link>
              <Link
                href="/poisk/"
                className="nav__search"
                aria-label="Поиск по словарю"
                title="Поиск по словарю"
              >
                <svg width="16" height="16" viewBox="0 0 15 15" fill="none" aria-hidden>
                  <circle cx="6.5" cy="6.5" r="4.75" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M10.2 10.2 13.5 13.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </Link>
              <AccountNav />
            </nav>

            <div className="header-tools">
              <ThemeToggle />
              <MobileNav sections={sections} />
            </div>
          </div>
        </header>

        {children}

        <footer className="site-footer">
          <div className="container">
            <div className="site-footer__grid">
              <div>
                <h3 className="site-footer__title">Лингворегионоведческий словарь Урала</h3>
                <p>
                  Справочник лексики, отражающей историю, культуру, географию, природу и промышленность
                  Уральского региона.
                </p>
                <p className="site-footer__authors">
                  <span>Авторы</span>
                  А. А. Евтюгина, М. А. Безрукова, И. С. Жаугаштина, Е. В. Кондюрина
                </p>
              </div>

              <div className="site-footer__col">
                <p className="site-footer__label">Разделы</p>
                {sections.map((section) => (
                  <Link key={section.slug} href={`/${section.slug}/`}>
                    {section.title}
                  </Link>
                ))}
              </div>

              <div className="site-footer__col">
                <p className="site-footer__label">Материалы</p>
                <Link href="/predislovie/">Предисловие</Link>
                <Link href="/kak-polzovatca-slovar/">Как пользоваться словарём</Link>
                <Link href="/spisok-sokr/">Список сокращений</Link>
                <Link href="/karta/">Карта Урала</Link>
                <Link href="/trenazher/">Мой словарь и тренажёр</Link>
                <Link href="/slovoli/">Уральское Словоли</Link>
                <Link href="/grammatica/">Задания по грамматике</Link>
                <Link href="/leksika/">Задания по лексике</Link>
                <Link href="/razrabotanie_uroki/">Разработанные уроки</Link>
              </div>
            </div>

            <div className="site-footer__bottom">
              <span>© DmitryGolikov</span>
              <span>Разработчик электронной версии: Д. М. Голиков</span>
            </div>
            </div>
          </footer>
          </AccessProvider>
        </AuthProvider>
        <ScrollDock />
        <PwaSetup />
      </body>
    </html>
  );
}
