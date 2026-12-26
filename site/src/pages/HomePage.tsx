import { useState } from 'react';
import { Notice } from '../components/Notice';
import { PluginRow } from '../components/PluginRow';
import { loadStats, type Resource, useResource } from '../data';
import { pluginHref, searchHref } from '../router';
import type { CatalogIndex, Releases, Stats } from '../types';
import { changes } from './changes';

const NOUNS: [keyof Stats['counts'], string][] = [['plugins', 'plugin'], ['skills', 'skill'], ['agents', 'agent'], ['hooks', 'hook'], ['releases', 'release']];

export function HomePage({ index, releases }: { index: CatalogIndex; releases: Resource<Releases> }) {
  const [q, setQ] = useState('');
  const stats = useResource('stats', loadStats);
  const latest = releases.status === 'ready' ? changes(index, releases.data) : null;

  return (
    <>
      <h1 tabIndex={-1}>{index.marketplace.name}</h1>
      <p className="lead">{index.marketplace.description} Read what a plugin does, see what it depends on, copy the install command.</p>
      <form role="search" className="search" onSubmit={(e) => { e.preventDefault(); window.location.hash = searchHref(q.trim(), null); }}>
        <label htmlFor="q">Search plugins, skills, agents and hooks</label>
        <div className="line">
          <input id="q" type="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="submit">Search</button>
        </div>
      </form>

      <h2>Plugins</h2>
      <ul className="rows">
        {index.plugins.map((p) => <PluginRow key={p.name} plugin={p} index={index} releases={releases.status === 'ready' ? releases.data.plugins[p.name] : undefined} />)}
      </ul>
      {stats.status === 'ready' && <p className="count">{NOUNS.map(([key, noun]) => { const n = stats.data.counts[key]; return `${n} ${noun}${n === 1 ? '' : 's'}`; }).join(', ')}</p>}
      {stats.status === 'error' && <Notice onRetry={stats.retry}>The totals could not be loaded ({stats.message}).</Notice>}

      <h2>Latest changes</h2>
      {releases.status === 'loading' && <p role="status">Loading the releases…</p>}
      {releases.status === 'error' && <Notice onRetry={releases.retry}>The releases could not be loaded ({releases.message}).</Notice>}
      {latest && (
        <>
          <ul>
            {latest.unreleased.map(({ plugin }) => <li key={plugin.name}><a href={pluginHref(plugin.name)}>{plugin.name}</a> {plugin.version}, not released yet</li>)}
            {latest.released.slice(0, 5).map(({ plugin, release }) => <li key={release.tag}><a href={pluginHref(plugin.name)}>{plugin.name}</a> {release.version}, released {release.date}</li>)}
          </ul>
          <p><a href="#/whats-new">What changed in each version</a></p>
        </>
      )}
    </>
  );
}
