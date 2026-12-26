import { pluginHref } from '../router';
import type { Plugin } from '../types';

/** Nested list of what a plugin installs. The build has already ruled out cycles. */
export function DependencyTree({ plugin, plugins }: { plugin: Plugin; plugins: Plugin[] }) {
  const direct = plugin.dependencies.filter((d) => d.direct);
  if (!direct.length) return <p>None. It installs on its own.</p>;
  const directNames = new Set(direct.map((d) => d.name));

  const branch = (of: Plugin, depth: number) => (
    <ul className={depth ? undefined : 'tree'}>
      {of.dependencies.filter((d) => d.direct).map((d) => {
        const target = plugins.find((p) => p.name === d.name);
        return (
          <li key={d.name}>
            <a href={pluginHref(d.name)}>{d.name}</a> <span className="range">{d.range}</span>
            {depth > 0 && !directNames.has(d.name) && <span className="indirect"> indirect</span>}
            {target?.dependencies.some((t) => t.direct) && branch(target, depth + 1)}
          </li>
        );
      })}
    </ul>
  );
  return branch(plugin, 0);
}
