'use client';

import { useState } from 'react';
import { exportFileName } from '@/lib/cardExport';
import { wordsPrintHtml, wordsToAnkiTsv, wordsToCsv, type WordRow } from '@/lib/wordExport';

function download(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** PDF без библиотек: печатная страница и диалог печати «Сохранить как PDF». */
function printWords(rows: WordRow[], title: string): boolean {
  const frame = window.open('', '_blank');
  if (!frame) return false;
  frame.document.open();
  frame.document.write(wordsPrintHtml(rows, title));
  frame.document.close();
  frame.focus();
  window.setTimeout(() => frame.print(), 300);
  return true;
}

/**
 * Экспорт личного словника: CSV для таблиц, TSV для Anki и PDF через печать.
 * Это свои данные ученика, поэтому право export_cards здесь не нужно.
 */
export default function WordExports({ rows, title }: { rows: WordRow[]; title: string }) {
  const [error, setError] = useState('');

  if (!rows.length) return null;

  return (
    <div className="exports">
      <p className="eyebrow">Экспорт словника</p>
      <p className="exports__hint">
        Выбрано {rows.length}. PDF сохраняется из диалога печати, CSV открывается в таблицах, TSV
        импортируется в Anki.
      </p>
      <div className="exports__actions">
        <button
          type="button"
          onClick={() =>
            download(`${exportFileName('slovnik')}.csv`, 'text/csv;charset=utf-8', wordsToCsv(rows))
          }
        >
          CSV
        </button>
        <button
          type="button"
          onClick={() =>
            download(
              `${exportFileName('slovnik-anki')}.tsv`,
              'text/tab-separated-values;charset=utf-8',
              wordsToAnkiTsv(rows),
            )
          }
        >
          Anki TSV
        </button>
        <button
          type="button"
          onClick={() => {
            setError('');
            if (!printWords(rows, title)) {
              setError('Браузер заблокировал окно печати — разрешите всплывающие окна для сайта.');
            }
          }}
        >
          PDF
        </button>
      </div>
      {error ? <p className="exports__error">{error}</p> : null}
    </div>
  );
}
