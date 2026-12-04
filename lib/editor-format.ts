/** Результат правки: новое значение поля и позиция курсора/выделения. */
export type TextEdit = {
  value: string;
  start: number;
  end: number;
};

const WRAP_PLACEHOLDER = 'текст';
const WORD_CHAR = /[\p{L}\p{N}_-]/u;

/** Маркер стоит прямо перед позицией (для «*» не считаем половину «**»). */
const hasMarkerBefore = (value: string, index: number, marker: string) => {
  if (value.slice(index - marker.length, index) !== marker) return false;
  return !(marker === '*' && value[index - 2] === '*');
};

/** Маркер стоит прямо после позиции (для «*» не считаем половину «**»). */
const hasMarkerAfter = (value: string, index: number, marker: string) => {
  if (value.slice(index, index + marker.length) !== marker) return false;
  return !(marker === '*' && value[index + 1] === '*');
};

/**
 * Жирный и курсив: оборачивает выделение маркером, снимает обёртку
 * у выделенного фрагмента или у слова под курсором.
 */
export function wrapSelection(
  value: string,
  start: number,
  end: number,
  marker: string,
): TextEdit {
  // Без выделения работаем со словом под курсором: так Ctrl+B внутри
  // «**слова**» снимает жирный, а не добавляет ещё одну пару звёздочек.
  if (start === end) {
    while (start > 0 && WORD_CHAR.test(value[start - 1])) start -= 1;
    while (end < value.length && WORD_CHAR.test(value[end])) end += 1;
  }

  const selected = value.slice(start, end);

  if (
    selected &&
    hasMarkerBefore(value, start, marker) &&
    hasMarkerAfter(value, end, marker)
  ) {
    const next = value.slice(0, start - marker.length) + selected + value.slice(end + marker.length);
    return {
      value: next,
      start: start - marker.length,
      end: end - marker.length,
    };
  }

  if (
    selected.length > marker.length * 2 &&
    selected.startsWith(marker) &&
    selected.endsWith(marker)
  ) {
    const inner = selected.slice(marker.length, selected.length - marker.length);
    return {
      value: value.slice(0, start) + inner + value.slice(end),
      start,
      end: start + inner.length,
    };
  }

  const text = selected || WRAP_PLACEHOLDER;
  const snippet = `${marker}${text}${marker}`;
  return {
    value: value.slice(0, start) + snippet + value.slice(end),
    start: start + marker.length,
    end: start + marker.length + text.length,
  };
}

/**
 * Подзаголовок, список, цитата: ставит или снимает префикс у каждой
 * непустой строки в выделении.
 */
export function toggleLinePrefix(
  value: string,
  start: number,
  end: number,
  prefix: string,
): TextEdit {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  const lineEndIndex = value.indexOf('\n', end);
  const lineEnd = lineEndIndex === -1 ? value.length : lineEndIndex;
  const lines = value.slice(lineStart, lineEnd).split('\n');
  const allPrefixed = lines.every((line) => !line.trim() || line.startsWith(prefix));

  const nextLines = lines.map((line) => {
    if (!line.trim()) return line;
    if (allPrefixed) return line.startsWith(prefix) ? line.slice(prefix.length) : line;
    return line.startsWith(prefix) ? line : `${prefix}${line}`;
  });
  const nextBlock = nextLines.join('\n');

  return {
    value: value.slice(0, lineStart) + nextBlock + value.slice(lineEnd),
    start: lineStart,
    end: lineStart + nextBlock.length,
  };
}

/**
 * Красная строка: отступ первой строки текущего абзаца. Если строка уже
 * начинается с отступа или это заголовок/список, отступ не дублируется.
 */
export function insertRedLine(value: string, start: number): TextEdit {
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  const lineEndIndex = value.indexOf('\n', start);
  const lineEnd = lineEndIndex === -1 ? value.length : lineEndIndex;
  const line = value.slice(lineStart, lineEnd);
  const marker = line.match(/^(#{1,6}\s|>\s|[-*+]\s|\d+\.\s)/);
  const indent = '&emsp;&emsp;';
  const at = lineStart + (marker ? marker[0].length : 0);

  if (value.slice(at, at + indent.length) === indent) {
    return { value, start, end: start };
  }

  return {
    value: value.slice(0, at) + indent + value.slice(at),
    start: start + indent.length,
    end: start + indent.length,
  };
}
