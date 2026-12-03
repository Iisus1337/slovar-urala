const STRESSED = /(\p{L}\u0301)/u;

/**
 * Заголовочное слово с выделенным ударным гласным. Буквы и знаки ударения
 * остаются прежними — добавляется только подчёркивание и подсказка.
 */
export default function StressedTitle({ text }: { text: string }) {
  const parts = text.split(STRESSED);

  return (
    <>
      {parts.map((part, index) =>
        STRESSED.test(part) ? (
          <span key={index} className="stress" title="Ударный гласный">
            {part}
          </span>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}
