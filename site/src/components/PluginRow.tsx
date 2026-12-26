import { pluginHref } from '../router';
import type { ArtifactKind, CatalogIndex, Plugin, PluginReleases } from '../types';
import { VersionStatus } from './VersionStatus';

/** "2 skills, 1 hook" */
export function composition(plugin: Plugin, index: CatalogIndex): string {
  const count = (kind: ArtifactKind) => index.artifacts.filter((a) => a.plugin === plugin.name && a.kind === kind).length;
  return (['skill', 'agent', 'hook'] as const).map((kind) => [count(kind), kind] as const)
    .filter(([n]) => n > 0).map(([n, kind]) => `${n} ${kind}${n === 1 ? '' : 's'}`).join(', ');
}

export function PluginRow({ plugin, index, releases }: { plugin: Plugin; index: CatalogIndex; releases: PluginReleases | undefined }) {
  const direct = plugin.dependencies.filter((d) => d.direct);
  return (
    <li className="row">
      <h3><a href={pluginHref(plugin.name)}>{plugin.name}</a></h3>
      <p className="facts"><VersionStatus version={plugin.version} releases={releases} /></p>
      <p>{plugin.description}</p>
      <p className="facts">
        {composition(plugin, index)}
        {direct.length > 0 && <>. Depends on {direct.map((d) => d.name).join(', ')}</>}
      </p>
    </li>
  );
}
