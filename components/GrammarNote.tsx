'use client';

import { useState } from 'react';
import { ABBREVIATIONS, ABBR_PATTERN } from '@/lib/abbr';

/** Сокращение с подсказкой: наведение на компьютере, нажатие на телефоне. */
function Term({ text, title }: { text: string; title: string }) {
  const [open, setOpen] = useState(false);

  return (
    <span className={open ? 'term is-open' : 'term'}>
      <button
        type="button"
        className="term__btn"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        {text}
        <span className="visually-hidden"> — {title}</span>
      </button>
      <span className="term__tip" aria-hidden>
        {title}
      </span>
    </span>
  );
}

/**
 * Грамматическая помета статьи: сокращения расшифровываются подсказкой.
 * Сам текст пометы не меняется — только оборачивается в кнопки.
 */
export default function GrammarNote({ text }: { text?: string }) {
  if (!text) return null;

  const parts = text.split(ABBR_PATTERN);

  return (
    <p className="entry__grammar">
      {parts.map((part, index) => {
        const title = ABBREVIATIONS[part];
        if (!title) return part;
        return <Term key={`${part}-${index}`} text={part} title={title} />;
      })}
    </p>
  );
}
