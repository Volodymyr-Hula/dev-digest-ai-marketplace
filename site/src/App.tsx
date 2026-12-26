import { useEffect, useRef } from 'react';
import { loadIndex, useResource } from './data';
import { parseRoute, useHash } from './router';

export function App() {
  const hash = useHash();
  const route = parseRoute(hash);
  const index = useResource('index', loadIndex);
  // The search page rewrites its own query while the user types; that is not a new page.
  const pageKey = route.page === 'search' ? 'search' : hash;
  const shown = useRef<string | null>(null);

  useEffect(() => {
    if (index.status !== 'ready') return;
    const heading = document.querySelector<HTMLElement>('h1');
    document.title = [heading?.textContent, index.data.marketplace.name].filter((t, i, all) => t && all.indexOf(t) === i).join(' · ');
    if (shown.current !== null && shown.current !== pageKey) {
      window.scrollTo(0, 0);
      heading?.focus({ preventScroll: true });
    }
    shown.current = pageKey;
  }, [pageKey, index.status]);

  if (index.status === 'loading') return <main><p role="status">Loading the catalog…</p></main>;
  if (index.status === 'error') {
    return (
      <main>
        <h1 tabIndex={-1}>The catalog could not be loaded</h1>
        <p role="alert">{index.message}</p>
        <button type="button" onClick={index.retry}>Try again</button>
        <p>The same content is <a href="https://github.com/Volodymyr-Hula/dev-digest-ai-marketplace">in the repository on GitHub</a>.</p>
      </main>
    );
  }
  return <main><h1 tabIndex={-1}>{route.page === 'not-found' ? 'Not found' : route.page === 'home' ? index.data.marketplace.name : route.page}</h1></main>;
}
