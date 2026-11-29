import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: false });

/** Превращает markdown в HTML с картинками-фигурами и внешними ссылками. */
function decorate(html: string): string {
  return html
    .replace(
      /<p>\s*<img src="([^"]+)" alt="([^"]*)"[^>]*>\s*<\/p>/g,
      (_m, src, alt) =>
        `<figure><img src="${src}" alt="${alt.replace(/"/g, '&quot;')}" loading="lazy" />${
          alt ? `<figcaption>${alt}</figcaption>` : ''
        }</figure>`,
    )
    .replace(
      /<p>\s*<img src="([^"]+)" alt=""[^>]*>\s*<\/p>/g,
      (_m, src) => `<figure><img src="${src}" alt="" loading="lazy" /></figure>`,
    )
    .replace(/<a href="(https?:\/\/[^"]+)"/g, '<a href="$1" target="_blank" rel="noreferrer noopener"');
}

/** Markdown → HTML. Используется и при сборке страниц, и в конструкторе статей. */
export function markdownToHtml(markdown: string): string {
  return decorate(marked.parse(markdown, { async: false }) as string);
}
