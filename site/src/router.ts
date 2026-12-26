import { useSyncExternalStore } from 'react';
import { type Kind, KINDS } from './types';

export type Route =
  | { page: 'home' }
  | { page: 'search'; q: string; kind: Kind | null }
  | { page: 'plugin'; name: string }
  | { page: 'artifact'; id: string }
  | { page: 'whats-new' }
  | { page: 'getting-started' }
  | { page: 'not-found' };

export function parseRoute(hash: string): Route {
  if (hash === '' || hash === '#' || hash === '#/') return { page: 'home' };
  const [path = '', query = ''] = hash.split(/\?(.*)/s);
  const parts = path.split('/');
  if (parts[0] !== '#') return { page: 'not-found' };
  let value: string;
  try {
    value = decodeURIComponent(parts[2] ?? '');
  } catch {
    return { page: 'not-found' };
  }
  if (parts.length === 2) {
    if (parts[1] === 'search') {
      const params = new URLSearchParams(query);
      return { page: 'search', q: params.get('q') ?? '', kind: KINDS.find((k) => k === params.get('kind')) ?? null };
    }
    if (parts[1] === 'whats-new' || parts[1] === 'getting-started') return { page: parts[1] };
  }
  if (parts.length === 3 && value) {
    if (parts[1] === 'plugin') return { page: 'plugin', name: value };
    if (parts[1] === 'artifact') return { page: 'artifact', id: value };
  }
  return { page: 'not-found' };
}

export const pluginHref = (name: string) => `#/plugin/${encodeURIComponent(name)}`;
export const artifactHref = (id: string) => `#/artifact/${encodeURIComponent(id)}`;
export function searchHref(q: string, kind: Kind | null): string {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (kind) params.set('kind', kind);
  return params.size ? `#/search?${params}` : '#/search';
}

/** Changes the address without a new history entry, for typing in the search field. */
export function replaceRoute(href: string) {
  history.replaceState(history.state, '', href);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

const subscribe = (notify: () => void) => {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
};
export const useHash = () => useSyncExternalStore(subscribe, () => window.location.hash);
