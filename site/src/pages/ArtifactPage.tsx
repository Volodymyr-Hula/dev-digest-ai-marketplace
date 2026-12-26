import { Fragment } from 'react';
import { Body } from '../components/Body';
import { Install } from '../components/Install';
import { sourceUrl } from '../install';
import { pluginHref } from '../router';
import type { Artifact, CatalogIndex, HookDetails, Invocation, Plugin } from '../types';

const INVOCATION: Record<Invocation, (name: string) => string> = {
  'user-and-model': (name) => `You call it with /${name}, or Claude loads it when it fits the task.`,
  'user-only': (name) => `Only you can start it, with /${name}.`,
  'model-only': () => 'Claude loads it when it fits the task. It is not in the slash menu.',
  agent: () => 'Claude hands it a task, or you name it in your request.',
  automatic: () => 'Runs by itself on its event while the plugin is enabled.',
};

export function ArtifactPage({ artifact, plugin, index }: { artifact: Artifact; plugin: Plugin; index: CatalogIndex }) {
  return (
    <>
      <h1 tabIndex={-1}>{artifact.name}</h1>
      <p className="facts">{artifact.kind} in <a href={pluginHref(plugin.name)}>{plugin.name}</a> {plugin.version}</p>
      <p className="lead">{artifact.description}</p>
      <div className="detail">
        <aside aria-label="Facts and installation">
          <Install plugin={plugin.name} index={index} />
          <h2>Facts</h2>
          <dl>
            <dt>Full name</dt><dd className="mono">{artifact.fullName}</dd>
            <dt>How it starts</dt><dd>{INVOCATION[artifact.invocation](artifact.fullName)}</dd>
            {artifact.kind !== 'hook' && Object.entries(artifact.details).map(([name, value]) => (
              <Fragment key={name}><dt>{name}</dt><dd className="mono">{value}</dd></Fragment>
            ))}
            <dt>Source</dt><dd><a href={sourceUrl(index, artifact.sourcePath)}>{artifact.sourcePath.split('/').slice(2).join('/')}</a></dd>
          </dl>
        </aside>
        <div className="text">
          {artifact.kind === 'hook'
            ? <Hook details={artifact.details} />
            : (
              <section>
                <h2>{artifact.sourcePath.split('/').at(-1)}</h2>
                <Body file={artifact.body} path={artifact.sourcePath} index={index} />
              </section>
            )}
        </div>
      </div>
    </>
  );
}

function Hook({ details }: { details: HookDetails }) {
  return (
    <section>
      <h2>What it runs</h2>
      {details.groups.map((group, i) => (
        <dl key={i}>
          <dt>Event</dt><dd className="mono">{details.event}</dd>
          <dt>Matcher</dt><dd className="mono">{group.matcher}</dd>
          <dt>Command</dt><dd className="mono">{group.commands.map((c) => <div key={c}>{c}</div>)}</dd>
        </dl>
      ))}
    </section>
  );
}
