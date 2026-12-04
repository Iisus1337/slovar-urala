'use client';

import { useEffect, useState } from 'react';

type Props = {
  label?: string;
  className?: string;
};

/** Кнопка «Правила игры» и модальное окно с правилами «Словоли». */
export default function SlovoliRules({ label = 'Правила игры', className = 'btn btn--ghost' }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <span className="slovoli-rules__mark" aria-hidden>
          ?
        </span>
        {label}
      </button>

      {open && (
        <div
          className="slovoli-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="slovoli-rules-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="slovoli-modal__panel slovoli-modal__panel--rules">
            <button
              type="button"
              className="slovoli-modal__close"
              onClick={() => setOpen(false)}
              aria-label="Закрыть правила"
            >
              ×
            </button>
            <p className="eyebrow">Игра дня</p>
            <h2 className="slovoli-modal__title" id="slovoli-rules-title">
              Как играть в «Словоли»
            </h2>
            <ol className="slovoli-rules">
              <li>
                Отгадайте слово из словаря Урала за 6 попыток. В игре слова из 5 или 6 букв —
                сетка подстраивается под длину загаданного слова.
              </li>
              <li>
                Вводите слово целиком: экранной клавиатурой или с физической — буквы А–Я,{' '}
                <kbd>Enter</kbd>, <kbd>Backspace</kbd>.
              </li>
              <li>
                <strong>Ё</strong> — отдельная клавиша, как в словаре: «БЕРЁЗА» не отгадать без
                неё.
              </li>
              <li>
                Принимаются только слова из словаря Урала — так подсказки остаются честными, а
                каждое слово ведёт к статье.
              </li>
              <li>
                Цвета: <span className="slovoli-chip is-correct">малахитовый</span> — буква на своём
                месте, <span className="slovoli-chip is-present">янтарный</span> — буква есть в
                слове, но в другом месте, <span className="slovoli-chip is-absent">графитовый</span>{' '}
                — буквы нет. Повторяющиеся буквы считаются по классическим правилам.
              </li>
              <li>
                «Слово дня» — одно для всех в течение дня (по Екатеринбургу), «Свободная игра» —
                бесконечные случайные слова для тренировки.
              </li>
              <li>
                После раунда открывается окно с ударением, озвучкой, толкованием и полной статьёй
                словаря.
              </li>
            </ol>
            <p className="slovoli-modal__note">
              Статистика хранится в браузере, а у вошедших — ещё и в профиле.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
