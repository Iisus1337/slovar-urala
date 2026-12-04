'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Задание — обычный HTML-файл из public/exercises. Показываем его прямо в потоке
 * страницы: высота фрейма подстраивается под содержимое, поэтому внутри нет
 * второго окна с прокруткой, а оформление наследует шрифты и фон сайта.
 */

const STYLE_ID = 'slovar-urala-embed-style';
const FONT_STYLE_ID = 'slovar-urala-fonts';

const FRAME_CSS = `
  html {
    min-height: 0 !important;
  }
  body {
    background: transparent !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    color: var(--sa-ink-soft, #3c4a43);
    font-family: var(--sa-font-sans, 'Inter', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif) !important;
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

    /** Задание живёт в палитре сайта: тёмная тема и шрифты передаются внутрь. */
    const applyTheme = () => {
      const doc = frame.contentDocument;
      if (!doc) return;

      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      const root = doc.documentElement;
      const theme = dark ? 'dark' : 'light';

      if (root.getAttribute('data-theme') !== theme) root.setAttribute('data-theme', theme);
      root.style.colorScheme = theme;
      root.classList.add('sa-embed');
    };

    /** Копируем самохостящиеся шрифты сайта, чтобы типографика совпадала. */
    const applyFonts = () => {
      const doc = frame.contentDocument;
      if (!doc) return;

      const source = getComputedStyle(document.documentElement);
      const serif = source.getPropertyValue('--font-serif').trim();
      const sans = source.getPropertyValue('--font-sans').trim();
      const root = doc.documentElement;

      if (serif) root.style.setProperty('--sa-theme-serif', serif);
      if (sans) root.style.setProperty('--sa-theme-sans', sans);

      if (doc.getElementById(FONT_STYLE_ID)) return;

      const faces: string[] = [];
      for (const sheet of Array.from(document.styleSheets)) {
        let rules: CSSRuleList | null = null;
        try {
          rules = sheet.cssRules;
        } catch {
          continue;
        }
        if (!rules) continue;
        for (const rule of Array.from(rules)) {
          if (rule.type === 5) faces.push(rule.cssText);
        }
      }

      if (!faces.length) return;

      const style = doc.createElement('style');
      style.id = FONT_STYLE_ID;
      style.textContent = faces.join('\n');
      (doc.head || doc.documentElement).appendChild(style);
    };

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

      applyTheme();
      applyFonts();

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

    // Тема сайта переключается без перезагрузки — передаём её в задание сразу.
    const themeObserver = new MutationObserver(applyTheme);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    window.addEventListener('resize', schedule);
    window.addEventListener('storage', applyTheme);
    const interval = window.setInterval(measure, 1500);

    return () => {
      frame.removeEventListener('load', onLoad);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('storage', applyTheme);
      window.clearInterval(interval);
      cancelAnimationFrame(raf);
      themeObserver.disconnect();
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
