const ALPHABET = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');

/** Буквы в порядке русского алфавита (латиница и прочее — в конце). */
export function sortLetters(letters: string[]): string[] {
  const rank = (letter: string) => {
    const index = ALPHABET.indexOf(letter);
    return index === -1 ? 100 : index;
  };
  return [...letters].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'ru'));
}
