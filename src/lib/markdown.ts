import { Marked, type Tokens } from 'marked';
import { imagePath } from './core/public';
import { href } from './routes';
import type { Lang } from './text';

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

/** An address that may become a link: https, mail, phone or a path of this website. Anything else is dropped. */
export function safeLink(url: string, lang: Lang): string | null {
  if (/^\/(?![/\\])/.test(url)) return href(lang, url);
  try {
    const parsed = new URL(url);
    return ['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol) ? parsed.href : null;
  } catch {
    return null;
  }
}

/** Renders the Markdown of a post. HTML in it is shown as text; images only from Core. */
export function renderMarkdown(source: string, lang: Lang): string {
  const marked = new Marked({
    gfm: true,
    renderer: {
      html: ({ text }: Tokens.HTML | Tokens.Tag) => escape(text),
      heading({ tokens, depth }) {
        // The title of the post is the only h1.
        const level = Math.min(depth + 1, 4);
        return `<h${level}>${this.parser.parseInline(tokens)}</h${level}>\n`;
      },
      link({ href: url, tokens }) {
        const text = this.parser.parseInline(tokens);
        const target = safeLink(url, lang);
        return target ? `<a href="${escape(target)}" rel="noopener">${text}</a>` : text;
      },
      image({ href: url, text }) {
        const src = imagePath(url);
        return src ? `<img src="${src}" alt="${escape(text)}" loading="lazy">` : escape(text);
      },
    },
  });
  return marked.parse(source, { async: false });
}
