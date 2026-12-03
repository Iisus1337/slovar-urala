/** Выгрузка личного словника: таблица CSV, колода Anki TSV и печатный PDF. */

export type WordRow = {
  title: string;
  sectionTitle: string;
  note?: string;
  known: boolean;
};

const clean = (value: string) => value.replace(/\s+/g, ' ').trim();

function csvCell(value: string): string {
  return `"${clean(value).replace(/"/g, '""')}"`;
}

function status(row: WordRow): string {
  return row.known ? 'знаю' : 'учу';
}

/** CSV с BOM: Excel открывает кириллицу без «кракозябр». */
export function wordsToCsv(rows: WordRow[]): string {
  const table = [['Слово', 'Раздел', 'Заметка', 'Статус'].map(csvCell).join(',')];
  for (const row of rows) {
    table.push(
      [row.title, row.sectionTitle, row.note ?? '', status(row)].map(csvCell).join(','),
    );
  }
  return `\uFEFF${table.join('\r\n')}\r\n`;
}

/** TSV для Anki: спереди слово, сзади раздел, заметка и статус. */
export function wordsToAnkiTsv(rows: WordRow[]): string {
  return `${rows
    .map(
      (row) =>
        `${clean(row.title)}\t${clean(
          [row.sectionTitle, row.note ?? '', status(row)].filter(Boolean).join(' · '),
        )}`,
    )
    .join('\n')}\n`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Печатная страница словника. PDF сохраняется из диалога печати браузера
 * («Сохранить как PDF»), поэтому поля и разрывы заданы здесь.
 */
export function wordsPrintHtml(rows: WordRow[], title: string): string {
  const list = rows
    .map((row, index) => {
      const meta = [row.sectionTitle, status(row)].filter(Boolean).map(escapeHtml).join(' · ');
      return `<li><span class="num">${index + 1}.</span><p class="word">${escapeHtml(
        row.title,
      )}</p><p class="meta">${meta}</p>${
        row.note ? `<p class="note">${escapeHtml(row.note)}</p>` : ''
      }</li>`;
    })
    .join('');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<title>Словарь Урала — ${escapeHtml(title)}</title>
<style>
  @page { size: A4; margin: 16mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #1c2b24; font-family: Georgia, 'PT Serif', 'Times New Roman', serif; }
  h1 { margin: 0 0 3mm; font-size: 20pt; color: #14684f; }
  .lead { margin: 0 0 8mm; font-size: 9.5pt; color: #5c6b63; font-family: Arial, sans-serif; }
  ol { margin: 0; padding: 0; list-style: none; }
  li { margin: 0 0 6mm; padding-bottom: 4mm; border-bottom: 0.4pt solid #cdd8d2; page-break-inside: avoid; }
  li:last-child { border-bottom: 0; }
  .num { float: left; width: 7mm; color: #8a968f; font-size: 9pt; font-family: Arial, sans-serif; }
  .word { margin: 0 0 1.5mm; font-size: 13pt; font-weight: 700; }
  .meta { margin: 0 0 2mm; font-size: 8.5pt; color: #5c6b63; font-family: Arial, sans-serif; }
  .note { margin: 0; font-size: 10pt; line-height: 1.5; }
  .foot { margin-top: 8mm; font-size: 8pt; color: #8a968f; font-family: Arial, sans-serif; }
</style>
</head>
<body>
<h1>${escapeHtml(title)}</h1>
<p class="lead">Словарь Урала · слов: ${rows.length} · снимок на ${new Date().toLocaleDateString(
    'ru-RU',
  )}</p>
<ol>${list}</ol>
<p class="foot">Лингворегионоведческий словарь Урала. Тексты статей приведены без изменений.</p>
</body>
</html>`;
}
