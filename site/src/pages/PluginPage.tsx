import { Body } from '../components/Body';
import { DependencyTree } from '../components/DependencyTree';
import { Install } from '../components/Install';
import { Notice } from '../components/Notice';
import { ReleaseNotes } from '../components/ReleaseNotes';
import { Channels, VersionStatus } from '../components/VersionStatus';
import type { Resource } from '../data';
import { sourceUrl } from '../install';
import { artifactHref, pluginHref } from '../router';
import type { CatalogIndex, Plugin, PluginReleases, Releases } from '../types';

const GROUPS = [['skill', 'Skills'], ['agent', 'Agents'], ['hook', 'Hooks']] as const;

export function PluginPage({ plugin, index, releases }: { plugin: Plugin; index: CatalogIndex; releases: Resource<Releases> }) {
  const own = releases.status === 'ready' ? releases.data.plugins[plugin.name] : undefined;
  const artifacts = index.artifacts.filter((a) => a.plugin === plugin.name);

  return (
    <>
      <h1 tabIndex={-1}>{plugin.name}</h1>
      <p className="lead">{plugin.description}</p>
      <div className="detail">
        <aside aria-label="Facts and installation">
          <Install plugin={plugin.name} index={index} />
          {own?.stable && own.stable !== plugin.version && (
            <p>
              The stable channel has version <strong>{own.stable}</strong>.{' '}
              <a href={sourceUrl(index, 'docs/RELEASES.md')}>How channels work</a>
            </p>
          )}

          <h2>Dependencies</h2>
          <DependencyTree plugin={plugin} plugins={index.plugins} />
          {plugin.usedBy.length > 0 && (
            <>
              <h2>Used by</h2>
              <ul className="tree">{plugin.usedBy.map((name) => <li key={name}><a href={pluginHref(name)}>{name}</a></li>)}</ul>
            </>
          )}

          <h2>Facts</h2>
          <dl>
            <dt>Version</dt><dd><VersionStatus version={plugin.version} releases={own} /></dd>
            <dt>Owner</dt><dd>{plugin.owners.join(', ')}</dd>
            <dt>Claude Code</dt><dd>{plugin.compatibility}</dd>
            <dt>License</dt><dd>{plugin.license}</dd>
            <dt>Source</dt><dd><a href={sourceUrl(index, plugin.sourcePath)}>{plugin.sourcePath}</a></dd>
          </dl>
        </aside>

        <div className="text">
          <section>
            <h2>What is inside</h2>
            {GROUPS.map(([kind, title]) => {
              const group = artifacts.filter((a) => a.kind === kind);
              return group.length > 0 && (
                <section key={kind}>
                  <h3>{title}</h3>
                  <ul>{group.map((a) => <li key={a.id}><a href={artifactHref(a.id)}>{a.name}</a></li>)}</ul>
                </section>
              );
            })}
          </section>
          <section>
            <h2>README</h2>
            <Body file={plugin.readme} path={`${plugin.sourcePath}/README.md`} index={index} />
          </section>
          <section>
            <h2>Compatibility</h2>
            <Body file={plugin.compatibilityBody} path={`${plugin.sourcePath}/COMPATIBILITY.md`} index={index} />
          </section>
          <section>
            <h2>Releases</h2>
            {releases.status === 'loading' && <p role="status">Loading the releases…</p>}
            {releases.status === 'error' && <Notice onRetry={releases.retry}>The releases could not be loaded ({releases.message}).</Notice>}
            {own && <History plugin={plugin} releases={own} index={index} />}
          </section>
        </div>
      </div>
    </>
  );
}

function History({ plugin, releases, index }: { plugin: Plugin; releases: PluginReleases; index: CatalogIndex }) {
  return (
    <>
      {releases.unreleasedNotes !== null && (
        <article className="release">
          <h3><span className="mono">{plugin.version}</span></h3>
          <p className="facts">In main, not released yet</p>
          <ReleaseNotes text={releases.unreleasedNotes} plugin={plugin} index={index} />
        </article>
      )}
      {releases.releases.map((r) => (
        <article key={r.tag} className="release">
          <h3><span className="mono">{r.version}</span><Channels version={r.version} releases={releases} /></h3>
          <p className="facts">Released {r.date}, <a href={`${index.marketplace.repository}/tree/${r.commit}/${plugin.sourcePath}`}>source of this version</a></p>
          <ReleaseNotes text={r.notes} plugin={plugin} index={index} />
        </article>
      ))}
    </>
  );
}
