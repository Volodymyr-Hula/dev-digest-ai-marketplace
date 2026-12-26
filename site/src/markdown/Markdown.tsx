import { type MouseEvent, useEffect, useId, useMemo, useRef } from 'react';
import { renderMarkdown } from './render';

interface Props {
  text: string;
  path: string;
  repository: string;
  commit: string;
}

export function Markdown({ text, path, repository, commit }: Props) {
  const id = useId();
  const idPrefix = `doc-${id.replace(/[^\w-]/g, '')}-`;
  const html = useMemo(() => renderMarkdown(text, { path, repository, commit }, idPrefix), [text, path, repository, commit, idPrefix]);
  const root = useRef<HTMLDivElement>(null);

  // Blocks that scroll sideways must be reachable with the keyboard; the others would only be extra Tab stops.
  useEffect(() => {
    const update = () => {
      for (const block of root.current?.querySelectorAll<HTMLElement>('pre, div') ?? []) {
        if (block.scrollWidth > block.clientWidth) block.tabIndex = 0;
        else block.removeAttribute('tabindex');
      }
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [html]);

  // The hash belongs to the router, so links inside the document scroll instead of changing it.
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    const href = (event.target as Element).closest('a')?.getAttribute('href');
    if (!href?.startsWith('#')) return;
    event.preventDefault();
    const heading = document.getElementById(href.slice(1));
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView();
  };

  return <div className="markdown" ref={root} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />;
}
