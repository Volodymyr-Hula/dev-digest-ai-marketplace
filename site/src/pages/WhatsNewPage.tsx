import { Notice } from '../components/Notice';
import { ReleaseNotes } from '../components/ReleaseNotes';
import { Channels } from '../components/VersionStatus';
import type { Resource } from '../data';
import { pluginHref } from '../router';
import type { CatalogIndex, Releases } from '../types';
import { changes } from './changes';

export function WhatsNewPage({ index, releases }: { index: CatalogIndex; releases: Resource<Releases> }) {
  return (
    <>
      <h1 tabIndex={-1}>What’s new</h1>
      {releases.status === 'loading' && <p role="status">Loading the releases…</p>}
      {releases.status === 'error' && <Notice onRetry={releases.retry}>The releases could not be loaded ({releases.message}).</Notice>}
      {releases.status === 'ready' && <Lists index={index} releases={releases.data} />}
    </>
  );
}

function Lists({ index, releases }: { index: CatalogIndex; releases: Releases }) {
  const { unreleased, released } = changes(index, releases);
  return (
    <>
      {unreleased.length > 0 && (
        <section>
          <h2>In main, not released</h2>
          {unreleased.map(({ plugin, notes }) => (
            <article key={plugin.name} className="release">
              <h3><a href={pluginHref(plugin.name)}>{plugin.name}</a> <span className="mono">{plugin.version}</span></h3>
              <ReleaseNotes text={notes} plugin={plugin} index={index} />
            </article>
          ))}
        </section>
      )}
      <section>
        <h2>Releases</h2>
        {!released.length && <p>No plugin has been released yet.</p>}
        {released.map(({ plugin, release, channels }) => (
          <article key={release.tag} className="release">
            <h3><a href={pluginHref(plugin.name)}>{plugin.name}</a> <span className="mono">{release.version}</span><Channels version={release.version} releases={channels} /></h3>
            <p className="facts">Released {release.date}</p>
            <ReleaseNotes text={release.notes} plugin={plugin} index={index} />
          </article>
        ))}
      </section>
    </>
  );
}
