import { describe, expect, test } from 'vitest';
import { renderMarkdown, resolveLink, sanitize, type Source, toHtml } from './render';

const source: Source = { path: 'plugins/app/skills/go/SKILL.md', repository: 'https://github.com/someone/market', commit: 'abc' };
const blob = 'https://github.com/someone/market/blob/abc';
// Parsed the way the page inserts it. A whole document would move a leading script to its head.
const dom = (html: string) => { const div = document.implementation.createHTMLDocument().createElement('div'); div.innerHTML = html; return div; };
const render = (markdown: string) => dom(renderMarkdown(markdown, source, 'p-'));

const HOSTILE = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '<svg onload=alert(1)><script>alert(1)</script></svg>',
  '<iframe src="https://example.com"></iframe>',
  '<a href="javascript:alert(1)">x</a>',
  '<a href="java&#10;script:alert(1)">x</a>',
  '<a href="data:text/html,<script>alert(1)</script>">x</a>',
  '<form action="https://example.com"><input name=password><button>Go</button></form>',
  '<p style="position:fixed" onclick="alert(1)" class="x" data-x="1">x</p>',
  '<math><mtext><table><mglyph><style><img src=x onerror=alert(1)>',
];
const FORBIDDEN = 'script, img, svg, math, iframe, form, input, button, style, object, embed, link, meta, base';

/** Nothing that runs code, loads something or imitates the page. */
function expectHarmless(root: Element) {
  expect(root.querySelectorAll(FORBIDDEN)).toHaveLength(0);
  for (const element of root.querySelectorAll('*')) {
    for (const { name, value } of element.attributes) {
      expect(['href', 'rel', 'id', 'start', 'align']).toContain(name);
      if (name === 'href') expect(value).toMatch(/^(https?:|mailto:|#)/);
    }
  }
}

describe('sanitize alone, without the Markdown step', () => {
  test.each(HOSTILE)('%s', (html) => expectHarmless(dom(sanitize(html))));

  test('keeps what the Markdown step produces', () => {
    const html = '<h3 id="p-a">A</h3><ol start="3"><li>x</li></ol><div><table><tbody><tr><td align="right">1</td></tr></tbody></table></div><a href="https://example.com" rel="noopener noreferrer">x</a>';
    expect(sanitize(html)).toBe(html);
  });
});

describe('Markdown step alone, before sanitize', () => {
  test.each(HOSTILE)('%s comes out as text', (html) => {
    const root = dom(toHtml(html, source, 'p-'));
    expectHarmless(root);
  });

  test.each([
    '[x](javascript:alert(1))', '[x](JaVaScRiPt:alert(1))', '[x](data:text/html;base64,AAAA)', '[x](vbscript:x)', '[x](//example.com)',
    '![x](javascript:alert(1))', '[x](<java\tscript:alert(1)>)', '[x](file:///etc/passwd)', '[x](q:/x)',
  ])('%s is not a link', (markdown) => {
    const root = dom(toHtml(markdown, source, 'p-'));
    for (const a of root.querySelectorAll('a')) expect(a.getAttribute('href')).toMatch(/^https:\/\/github\.com\/someone\/market\/blob\/abc\//);
  });

  test('quotes cannot leave an attribute', () => {
    expectHarmless(dom(toHtml('[x](https://example.com/"onmouseover="alert(1)) ![" onerror="alert(1)](https://example.com/a.png)', source, 'p-')));
  });
});

test('the whole chain ends with sanitize', () => {
  // The Markdown step adds a class to code with a language; only sanitize removes it.
  expect(toHtml('```ts\nx\n```', source, 'p-')).toContain('class=');
  expect(renderMarkdown('```ts\nx\n```', source, 'p-')).not.toContain('class=');
});

test('raw HTML and placeholders stay readable', () => {
  expect(render('Use <slug> and <b>bold</b>.').textContent).toContain('Use <slug> and <b>bold</b>.');
});

test('an image becomes a link with its text', () => {
  const root = render('![Diagram](docs/a.png)');
  expect(root.querySelector('a')?.textContent).toBe('Diagram');
  expect(root.querySelector('a')?.getAttribute('href')).toBe(`${blob}/plugins/app/skills/go/docs/a.png`);
});

test('relative links lead to GitHub at the built commit', () => {
  const to = (href: string) => resolveLink(href, source, 'p-');
  expect(to('references/a.md')).toBe(`${blob}/plugins/app/skills/go/references/a.md`);
  expect(to('./a b.md')).toBe(`${blob}/plugins/app/skills/go/a%20b.md`);
  expect(to('a%20b.md#part')).toBe(`${blob}/plugins/app/skills/go/a%20b.md#part`);
  expect(to('../../README.md')).toBe(`${blob}/plugins/app/README.md`);
  expect(to('/docs/x.md')).toBe(`${blob}/docs/x.md`);
  expect(to('../../../../../x.md')).toBeNull();
  expect(to('/../x.md')).toBeNull();
  expect(render('[secret](../../../../../x.md)').innerHTML.trim()).toBe('<p>secret</p>');
});

test('external links', () => {
  const a = render('[x](https://example.com/?a=1&b=2)').querySelector('a');
  expect(a?.getAttribute('href')).toBe('https://example.com/?a=1&b=2');
  expect(a?.getAttribute('rel')).toBe('noopener noreferrer');
  expect(render('<me@example.com>').querySelector('a')?.getAttribute('href')).toBe('mailto:me@example.com');
});

test('headings go below the headings of the page and anchors find them', () => {
  const root = render('# Top `x`\n\n## Which version ran\n\n## Which version ran\n\n[see](#which-version-ran)');
  expect([...root.querySelectorAll('h3, h4')].map((h) => [h.tagName, h.id])).toEqual([
    ['H3', 'p-top-x'], ['H4', 'p-which-version-ran'], ['H4', 'p-which-version-ran-1'],
  ]);
  expect(root.querySelector('a')?.getAttribute('href')).toBe('#p-which-version-ran');
});

test('tables, code and task lists', () => {
  const root = render('| a | b |\n|---|--:|\n| `x` | 1 |\n\n```html\n<b>\n```\n\n- [x] done\n- [ ] open\n');
  expect(root.querySelector('div > table td[align=right]')?.textContent).toBe('1');
  expect(root.querySelector('pre code')?.textContent).toBe('<b>\n');
  expect([...root.querySelectorAll('li')].map((li) => li.textContent?.trim())).toEqual(['☑ done', '☐ open']);
});
