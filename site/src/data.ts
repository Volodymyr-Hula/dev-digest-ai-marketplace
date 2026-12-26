import { useCallback, useEffect, useState } from 'react';
import { type CatalogIndex, type Releases, SCHEMA_VERSION, type Stats } from './types';

const cache = new Map<string, Promise<unknown>>();

/** Fetches a file of the catalog once. A failed request is not kept, so it can be tried again. */
function load<T>(path: string, read: (response: Response) => Promise<T>): Promise<T> {
  const known = cache.get(path) as Promise<T> | undefined;
  if (known) return known;
  const request = (async () => {
    // no-cache: the browser asks the server whether its copy is still current.
    const response = await fetch(`${import.meta.env.BASE_URL}${path}`, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`${path}: the server answered ${response.status}`);
    return read(response);
  })();
  cache.set(path, request);
  request.catch(() => cache.delete(path));
  return request;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

function loadJson<T>(path: string, fits: (value: Record<string, unknown>) => boolean): Promise<T> {
  return load(path, async (response) => {
    let value: unknown;
    try {
      value = await response.json();
    } catch {
      throw new Error(`${path}: not valid JSON`);
    }
    if (!isObject(value)) throw new Error(`${path}: unexpected content`);
    if (value.schemaVersion !== SCHEMA_VERSION) throw new Error(`${path}: made for another version of this site`);
    if (!fits(value)) throw new Error(`${path}: unexpected content`);
    return value as T;
  });
}

export const loadIndex = () => loadJson<CatalogIndex>('index.json', (v) => isObject(v.marketplace) && Array.isArray(v.plugins) && Array.isArray(v.artifacts));
export const loadReleases = () => loadJson<Releases>('releases.json', (v) => isObject(v.plugins));
export const loadStats = () => loadJson<Stats>('stats.json', (v) => isObject(v.counts));
export const loadBody = (path: string) => load(path, (response) => response.text());

/** For tests. */
export const clearCache = () => cache.clear();

export type Resource<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; message: string; retry: () => void };

/** Runs `loader` again when `key` changes or on retry. */
export function useResource<T>(key: string, loader: () => Promise<T>): Resource<T> {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ key: string; attempt: number; data?: T; message?: string }>();
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  useEffect(() => {
    let current = true;
    loader().then(
      (data) => { if (current) setState({ key, attempt, data }); },
      (error: unknown) => { if (current) setState({ key, attempt, message: error instanceof Error ? error.message : String(error) }); },
    );
    return () => { current = false; };
    // `loader` is a new function on every render; `key` says what it loads.
  }, [key, attempt]);
  if (!state || state.key !== key || state.attempt !== attempt) return { status: 'loading' };
  if (state.message !== undefined) return { status: 'error', message: state.message, retry };
  return { status: 'ready', data: state.data as T };
}
