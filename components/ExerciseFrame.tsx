'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Задание — обычный HTML-файл из public/exercises. Показываем его прямо в потоке
 * страницы: высота фрейма подстраивается под содержимое, поэтому внутри нет
 * второго окна с прокруткой, а оформление наследует шрифты и фон сайта.
 */

const STYLE_ID = 'slovar-urala-embed-style';

const FRAME_CSS = `
  html {
    background: transparent !important;
    min-height: 0 !important;
  }
  body {
    background: transparent !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    color: #3c4a43;
    font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif !important;
    -webkit-font-smoothing: antialiased;
    overflow-x: hidden;
  }
  body > * {
    min-height: 0 !important;
  }
`;

export default function ExerciseFrame({ src, title }: { src: string; title: string }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(560);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    let raf = 0;
    let observers: { disconnect: () => void }[] = [];

    const measure = () => {
      const doc = frame.contentDocument;
      const body = doc?.body;
      if (!body) return;

      const next = Math.ceil(
        Math.max(body.getBoundingClientRect().height, body.scrollHeight, body.offsetHeight),
      );

      if (next > 0) {
        setHeight((prev) => (Math.abs(prev - next) > 2 ? next : prev));
        setReady(true);
      }
    };

    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };

    const attach = () => {
      const doc = frame.contentDocument;
      if (!doc) return;

      if (!doc.getElementById(STYLE_ID)) {
        const style = doc.createElement('style');
        style.id = STYLE_ID;
        style.textContent = FRAME_CSS;
        (doc.head || doc.documentElement).appendChild(style);
      }

      // Встроенному заданию не нужна собственная «карточка-окно».
      doc.documentElement.classList.add('sa-embed');

      observers.forEach((observer) => observer.disconnect());
      observers = [];

      const resize = new ResizeObserver(schedule);
      if (doc.documentElement) resize.observe(doc.documentElement);
      if (doc.body) resize.observe(doc.body);

      const mutation = new MutationObserver(schedule);
      if (doc.documentElement) {
        mutation.observe(doc.documentElement, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
        });
      }

      observers = [resize, mutation];

      doc.querySelectorAll('img').forEach((image) => {
        image.addEventListener('load', schedule, { once: true });
      });

      schedule();
    };

    const onLoad = () => {
      attach();
      schedule();
    };

    frame.addEventListener('load', onLoad);
    attach();

    window.addEventListener('resize', schedule);
    const interval = window.setInterval(measure, 1500);

    return () => {
      frame.removeEventListener('load', onLoad);
      window.removeEventListener('resize', schedule);
      window.clearInterval(interval);
      cancelAnimationFrame(raf);
      observers.forEach((observer) => observer.disconnect());
    };
  }, [src]);

  return (
    <div className="exercise__frame">
      <iframe
        ref={frameRef}
        src={src}
        title={title}
        scrolling="no"
        className={ready ? 'is-ready' : undefined}
        style={{ height }}
      />
    </div>
  );
}
