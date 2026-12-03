'use client';

import { useEffect } from 'react';

/** Регистрирует service worker: после первого визита сайт открывается офлайн. */
export default function PwaSetup() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (!('serviceWorker' in navigator)) return;

    const timer = window.setTimeout(() => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }, 1200);

    return () => window.clearTimeout(timer);
  }, []);

  return null;
}
