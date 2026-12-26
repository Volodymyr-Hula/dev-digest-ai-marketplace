import { useMemo, useState } from 'react';
import { Notice } from '../components/Notice';
import { useResource } from '../data';
import { artifactHref, pluginHref, replaceRoute, searchHref } from '../router';
import { type CatalogIndex, type Kind, KINDS } from '../types';
import { createSearch, loadTexts } from './index';

const LABELS: Record<Kind, string> = { plugin: 'Plugins', skill: 'Skills', agent: 'Agents', hook: 'Hooks' };
const NO_TEXTS = new Map<string, string>();

export function SearchPage({ index, q, kind }: { index: CatalogIndex; q: string; kind: Kind | null }) {
  // The texts are only needed once there is something to look for.
  const [started, setStarted] = useState(false);
  if (q.trim() && !started) setStarted(true);
  const texts = useResource(started ? 'texts' : 'idle', async () => (started ? loadTexts(index) : { byId: NO_TEXTS, missing: 0 }));
  const byId = texts.status === 'ready' ? texts.data.byId : NO_TEXTS;
  const search = useMemo(() => createSearch(index, byId), [index, byId]);
  const results = search(q, kind);
  const query = q.trim();
  // While the texts load, "nothing found" could still be wrong.
  const loading = texts.status === 'loading' && query !== '';
  const count = `${results.length} ${results.length === 1 ? 'result' : 'results'}`;

  return (
    <>
      <h1 tabIndex={-1}>Search</h1>
      <form role="search" className="search" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="q">Name, keyword or any word from the documentation</label>
        <input id="q" type="search" autoComplete="off" value={q} onChange={(e) => replaceRoute(searchHref(e.target.value, kind))} />
        <fieldset>
          <legend>Show</legend>
          {[null, ...KINDS].map((k) => (
            <label key={k ?? 'all'}>
              <input type="radio" name="kind" checked={kind === k} onChange={() => replaceRoute(searchHref(q, k))} />
              {k ? LABELS[k] : 'Everything'}
            </label>
          ))}
        </fieldset>
      </form>

      <p role="status" className="count">{loading ? `${count} so far, reading the documentation…` : query ? `${count} for “${query}”` : count}</p>
      {texts.status === 'ready' && texts.data.missing > 0 && (
        <Notice>Some texts could not be loaded. Search covers names, keywords and descriptions, and the texts that did load.</Notice>
      )}

      <ul className="rows">
        {results.map((entry) => (
          <li key={entry.id} className="row">
            <h2><a href={entry.kind === 'plugin' ? pluginHref(entry.id) : artifactHref(entry.id)}>{entry.name}</a></h2>
            <p className="facts">{entry.kind === 'plugin' ? 'plugin' : `${entry.kind} in ${entry.plugin}`}</p>
            <p>{entry.description}</p>
          </li>
        ))}
      </ul>

      {!results.length && !loading && (
        <section aria-labelledby="nothing">
          <h2 id="nothing">Nothing found{query && <> for “{query}”</>}</h2>
          {kind && <p>The filter shows only {LABELS[kind].toLowerCase()}. <button type="button" onClick={() => replaceRoute(searchHref(q, null))}>Search everything</button></p>}
          <p>These are all the plugins:</p>
          <ul>
            {index.plugins.map((p) => <li key={p.name}><a href={pluginHref(p.name)}>{p.name}</a>: {p.description}</li>)}
          </ul>
        </section>
      )}
    </>
  );
}
