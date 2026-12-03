'use client';

import { useState } from 'react';
import { useAccess } from '@/components/AccessProvider';
import {
  cardsPrintHtml,
  cardsToAnkiTsv,
  cardsToCsv,
  exportFileName,
  type ExportCard,
} from '@/lib/cardExport';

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
function printCards(cards: ExportCard[], title: string): boolean {
  const frame = window.open('', '_blank');
  if (!frame) return false;
  frame.document.open();
  frame.document.write(cardsPrintHtml(cards, title));
  frame.document.close();
  frame.focus();
  window.setTimeout(() => frame.print(), 300);
  return true;
}

/**
 * Выгрузка карточек: CSV для таблиц, TSV для Anki и PDF через печать.
 * Кнопки видит только преподаватель — право export_cards.
 */
export default function CardExports({ cards, title }: { cards: ExportCard[]; title: string }) {
  const { can } = useAccess();
  const [error, setError] = useState('');

  if (!can('export_cards') || !cards.length) return null;

  return (
    <div className="exports">
      <p className="eyebrow">Экспорт карточек</p>
      <p className="exports__hint">
        Выбрано {cards.length}. PDF сохраняется из диалога печати, CSV открывается в таблицах, TSV
        импортируется в Anki.
      </p>
      <div className="exports__actions">
        <button
          type="button"
          onClick={() =>
            download(`${exportFileName('kartochki')}.csv`, 'text/csv;charset=utf-8', cardsToCsv(cards))
          }
        >
          CSV
        </button>
        <button
          type="button"
          onClick={() =>
            download(`${exportFileName('anki')}.tsv`, 'text/tab-separated-values;charset=utf-8', cardsToAnkiTsv(cards))
          }
        >
          Anki TSV
        </button>
        <button
          type="button"
          onClick={() => {
            setError('');
            if (!printCards(cards, title)) {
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
