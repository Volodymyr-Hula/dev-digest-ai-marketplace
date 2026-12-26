import { type MouseEvent, useEffect, useRef } from 'react';
import { loadIndex, loadReleases, type Resource, useResource } from './data';
import { ArtifactPage } from './pages/ArtifactPage';
import { GettingStartedPage } from './pages/GettingStartedPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PluginPage } from './pages/PluginPage';
import { WhatsNewPage } from './pages/WhatsNewPage';
import { parseRoute, type Route, useHash } from './router';
import { SearchPage } from './search/SearchPage';
import type { CatalogIndex, Releases } from './types';

const REPOSITORY = 'https://github.com/Volodymyr-Hula/dev-digest-ai-marketplace';
const NAV = [['#/', 'Plugins', 'home'], ['#/search', 'Search', 'search'], ['#/whats-new', 'What’s new', 'whats-new'], ['#/getting-started', 'Getting started', 'getting-started']] as const;

export function App() {
  const hash = useHash();
  const route = parseRoute(hash);
  const index = useResource('index', loadIndex);
  const releases = useResource('releases', loadReleases);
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

  // "#main" as an address would be a route, so the link moves focus itself.
  const skip = (event: MouseEvent) => {
    event.preventDefault();
    document.querySelector<HTMLElement>('main')?.focus();
  };

  return (
    <>
      <a className="skip" href="#main" onClick={skip}>Skip to content</a>
      <header className="site-header">
        <a className="home" href="#/">dev-digest-ai-marketplace</a>
        <nav aria-label="Main">
          <ul>{NAV.map(([href, label, page]) => <li key={href}><a href={href} aria-current={route.page === page ? 'page' : undefined}>{label}</a></li>)}</ul>
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        {index.status === 'loading' && <p role="status">Loading the catalog…</p>}
        {index.status === 'error' && (
          <>
            <h1 tabIndex={-1}>The catalog could not be loaded</h1>
            <p role="alert">{index.message}</p>
            <button type="button" onClick={index.retry}>Try again</button>
            <p>The same content is <a href={REPOSITORY}>in the repository on GitHub</a>.</p>
          </>
        )}
        {index.status === 'ready' && <Page key={pageKey} route={route} index={index.data} releases={releases} />}
      </main>
      <footer className="site-footer">
        {index.status === 'ready'
          ? <>Built from <a href={`${index.data.marketplace.repository}/tree/${index.data.commit}`}>{index.data.commit.slice(0, 7)}</a> of <a href={index.data.marketplace.repository}>the repository</a>.</>
          : <a href={REPOSITORY}>Repository on GitHub</a>}
      </footer>
    </>
  );
}

function Page({ route, index, releases }: { route: Route; index: CatalogIndex; releases: Resource<Releases> }) {
  switch (route.page) {
    case 'home': return <HomePage index={index} releases={releases} />;
    case 'search': return <SearchPage index={index} q={route.q} kind={route.kind} />;
    case 'whats-new': return <WhatsNewPage index={index} releases={releases} />;
    case 'getting-started': return <GettingStartedPage index={index} />;
    case 'plugin': {
      const plugin = index.plugins.find((p) => p.name === route.name);
      return plugin ? <PluginPage plugin={plugin} index={index} releases={releases} /> : <NotFoundPage />;
    }
    case 'artifact': {
      const artifact = index.artifacts.find((a) => a.id === route.id);
      const plugin = index.plugins.find((p) => p.name === artifact?.plugin);
      return artifact && plugin ? <ArtifactPage artifact={artifact} plugin={plugin} index={index} /> : <NotFoundPage />;
    }
    case 'not-found': return <NotFoundPage />;
  }
}
