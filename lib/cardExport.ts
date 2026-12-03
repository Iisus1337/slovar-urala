/** Выгрузка карточек тренажёра: таблица CSV, колода Anki TSV и печатный PDF. */

export type ExportCard = {
  slug: string;
  title: string;
  subtitle: string;
  sectionTitle: string;
  excerpt: string;
};

const clean = (value: string) => value.replace(/\s+/g, ' ').trim();

function csvCell(value: string): string {
  return `"${clean(value).replace(/"/g, '""')}"`;
}

/** CSV с BOM: Excel открывает кириллицу без «кракозябр». */
export function cardsToCsv(cards: ExportCard[]): string {
  const rows = [['Слово', 'Помета', 'Раздел', 'Начало статьи'].map(csvCell).join(',')];
  for (const card of cards) {
    rows.push(
      [card.title, card.subtitle, card.sectionTitle, card.excerpt].map(csvCell).join(','),
    );
  }
  return `\uFEFF${rows.join('\r\n')}\r\n`;
}

/** TSV для Anki: первая колонка — лицевая сторона, вторая — оборот. */
export function cardsToAnkiTsv(cards: ExportCard[]): string {
  return `${cards
    .map(
      (card) =>
        `${clean(card.title)}\t${clean(
          [card.subtitle, card.sectionTitle, card.excerpt].filter(Boolean).join(' · '),
        )}`,
    )
    .join('\n')}\n`;
}

export function exportFileName(prefix: string, date = new Date()): string {
  const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
  return `slovar-urala-${prefix}-${day}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Печатная страница карточек. PDF сохраняется из диалога печати браузера
 * («Сохранить как PDF»), поэтому шрифты, поля и разрывы заданы здесь.
 */
export function cardsPrintHtml(cards: ExportCard[], title: string): string {
  const list = cards
    .map((card, index) => {
      const meta = [card.subtitle, card.sectionTitle].filter(Boolean).map(escapeHtml).join(' · ');
      return `<li><span class="num">${index + 1}.</span><p class="word">${escapeHtml(
        card.title,
      )}</p>${meta ? `<p class="meta">${meta}</p>` : ''}${
        card.excerpt ? `<p class="text">${escapeHtml(card.excerpt)}</p>` : ''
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
  .text { margin: 0; font-size: 10pt; line-height: 1.5; }
  .foot { margin-top: 8mm; font-size: 8pt; color: #8a968f; font-family: Arial, sans-serif; }
</style>
</head>
<body>
<h1>${escapeHtml(title)}</h1>
<p class="lead">Словарь Урала · карточек: ${cards.length} · снимок на ${new Date().toLocaleDateString(
    'ru-RU',
  )}</p>
<ol>${list}</ol>
<p class="foot">Лингворегионоведческий словарь Урала. Тексты статей приведены без изменений.</p>
</body>
</html>`;
}
