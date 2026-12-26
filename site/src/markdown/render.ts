import DOMPurify, { type Config } from 'dompurify';
import { Marked, type Tokens } from 'marked';

export interface Source {
  /** Path of the Markdown file in the repository. Relative links start from its folder. */
  path: string;
  repository: string;
  commit: string;
}

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

const slug = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-');

/** Address of a link, or null when only its text may stay. */
export function resolveLink(href: string, source: Source, idPrefix: string): string | null {
  const target = href.trim();
  if (target.startsWith('#')) return target.length > 1 ? `#${idPrefix}${slug(safeDecode(target.slice(1)))}` : null;
  if (/^(https?:\/\/|mailto:)/i.test(target)) return target;
  // Any other scheme, protocol-relative addresses and Windows-style paths.
  if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//') || target.includes('\\')) return null;
  const [, file = '', suffix = ''] = /^([^?#]*)(.*)$/s.exec(target) ?? [];
  if (!file) return null;
  const parts = file.startsWith('/') ? [] : source.path.split('/').slice(0, -1);
  for (const part of safeDecode(file).split('/')) {
    if (part === '' || part === '.') continue;
    if (part !== '..') parts.push(part);
    else if (parts.pop() === undefined) return null;
  }
  return `${source.repository}/blob/${source.commit}/${parts.map(encodeURIComponent).join('/')}${suffix}`;
}

function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** Markdown to HTML. Raw HTML in the source comes out as text. The result still has to pass `sanitize`. */
export function toHtml(markdown: string, source: Source, idPrefix: string): string {
  const seen = new Map<string, number>();
  const link = (href: string, label: string) => {
    const address = resolveLink(href, source, idPrefix);
    if (address === null) return label;
    return `<a href="${escapeHtml(address)}"${address.startsWith('#') ? '' : ' rel="noopener noreferrer"'}>${label}</a>`;
  };
  const marked = new Marked({
    gfm: true,
    renderer: {
      html: ({ text }: Tokens.HTML | Tokens.Tag) => escapeHtml(text),
      link({ href, tokens }: Tokens.Link) { return link(href, this.parser.parseInline(tokens)); },
      image: ({ href, text }: Tokens.Image) => link(href, escapeHtml(text || 'image')),
      checkbox: ({ checked }: Tokens.Checkbox) => (checked ? '☑ ' : '☐ '),
      heading({ tokens, depth }: Tokens.Heading) {
        // The page has the h1 and a h2 for the section this text is in.
        const level = Math.min(depth + 2, 6);
        const base = slug(this.parser.parseInline(tokens, this.parser.textRenderer));
        const n = seen.get(base) ?? 0;
        seen.set(base, n + 1);
        return `<h${level} id="${escapeHtml(`${idPrefix}${base}${n ? `-${n}` : ''}`)}">${this.parser.parseInline(tokens)}</h${level}>\n`;
      },
      table(token: Tokens.Table) {
        const row = (cells: Tokens.TableCell[], tag: 'th' | 'td') =>
          `<tr>${cells.map((c) => `<${tag}${c.align ? ` align="${c.align}"` : ''}>${this.parser.parseInline(c.tokens)}</${tag}>`).join('')}</tr>`;
        // The div scrolls when the table is wider than the page.
        return `<div><table><thead>${row(token.header, 'th')}</thead><tbody>${token.rows.map((r) => row(r, 'td')).join('')}</tbody></table></div>\n`;
      },
    },
  });
  return marked.parse(markdown, { async: false });
}

const POLICY: Config = {
  ALLOWED_TAGS: [
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'blockquote', 'ul', 'ol', 'li', 'a', 'strong', 'em', 'del', 'code', 'pre',
    'div', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
  ],
  ALLOWED_ATTR: ['href', 'rel', 'id', 'start', 'align'],
  ALLOW_DATA_ATTR: false,
  ALLOW_ARIA_ATTR: false,
  ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|#)/i,
  // These hold no address, so the pattern above must not judge them.
  ADD_URI_SAFE_ATTR: ['rel', 'start', 'align'],
};

export const sanitize = (html: string): string => DOMPurify.sanitize(html, POLICY);

export const renderMarkdown = (markdown: string, source: Source, idPrefix: string) => sanitize(toHtml(markdown, source, idPrefix));
