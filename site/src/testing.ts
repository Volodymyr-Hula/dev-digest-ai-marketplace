// Shared by the tests: a small catalog and a fake server.
import { vi } from 'vitest';
import type { CatalogIndex, PluginReleases, Releases } from './types';

const plugin = (name: string, more: Partial<CatalogIndex['plugins'][number]> = {}): CatalogIndex['plugins'][number] => ({
  name, version: '1.0.0', description: `About ${name}.`, owners: ['@team'], author: 'Someone', license: 'MIT', keywords: [],
  compatibility: 'any version', dependencies: [], usedBy: [], artifacts: [], sourcePath: `plugins/${name}`,
  readme: `bodies/${name}.readme.md`, compatibilityBody: `bodies/${name}.compatibility.md`, ...more,
});

export const catalog: CatalogIndex = {
  schemaVersion: 1,
  commit: 'c'.repeat(40),
  marketplace: { name: 'market', description: 'Test plugins.', owner: 'Someone', repository: 'https://github.com/someone/market' },
  plugins: [
    plugin('base', { keywords: ['foundation'], usedBy: ['mid'], artifacts: ['base.skill.rules'] }),
    plugin('mid', { dependencies: [{ name: 'base', range: '^1.0.0', direct: true }], usedBy: ['app'], artifacts: ['mid.agent.worker'] }),
    plugin('app', {
      version: '1.1.0',
      dependencies: [{ name: 'mid', range: '^1.0.0', direct: true }, { name: 'base', range: '^1.0.0', direct: false }],
      artifacts: ['app.skill.run-plan', 'app.hook.PostToolUse'],
    }),
  ],
  artifacts: [
    { id: 'base.skill.rules', kind: 'skill', name: 'rules', plugin: 'base', fullName: 'base:rules', description: 'Layer rules.', invocation: 'model-only', details: {}, sourcePath: 'plugins/base/skills/rules/SKILL.md', body: 'bodies/base.skill.rules.md' },
    { id: 'mid.agent.worker', kind: 'agent', name: 'worker', plugin: 'mid', fullName: 'mid:worker', description: 'Does work.', invocation: 'agent', details: { tools: 'Read, Grep' }, sourcePath: 'plugins/mid/agents/worker.md', body: 'bodies/mid.agent.worker.md' },
    { id: 'app.skill.run-plan', kind: 'skill', name: 'run-plan', plugin: 'app', fullName: 'app:run-plan', description: 'Carries out a plan.', invocation: 'user-only', details: { 'argument-hint': '<plan>' }, sourcePath: 'plugins/app/skills/run-plan/SKILL.md', body: 'bodies/app.skill.run-plan.md' },
    { id: 'app.hook.PostToolUse', kind: 'hook', name: 'PostToolUse', plugin: 'app', fullName: 'app:PostToolUse', description: 'Records steps.', invocation: 'automatic', details: { event: 'PostToolUse', groups: [{ matcher: 'Write', commands: ['node ledger.mjs'] }] }, sourcePath: 'plugins/app/hooks/hooks.json' },
  ],
};

const release = (version: string, date: string) => ({ version, tag: `app--v${version}`, commit: 'a'.repeat(40), date, notes: `Notes of ${version}.` });

/** The four states a plugin can be in. */
export const releaseStates = {
  noTags: { current: '1.0.0', currentReleased: false, latest: null, stable: null, unreleasedNotes: 'Notes of 1.0.0.', releases: [] },
  current: { current: '1.0.0', currentReleased: true, latest: '1.0.0', stable: null, unreleasedNotes: null, releases: [release('1.0.0', '2026-01-02')] },
  behindStable: { current: '1.1.0', currentReleased: true, latest: '1.1.0', stable: '1.0.0', unreleasedNotes: null, releases: [release('1.1.0', '2026-02-03'), release('1.0.0', '2026-01-02')] },
  ahead: { current: '1.2.0', currentReleased: false, latest: '1.1.0', stable: '1.0.0', unreleasedNotes: 'Notes of 1.2.0.', releases: [release('1.1.0', '2026-02-03'), release('1.0.0', '2026-01-02')] },
} satisfies Record<string, PluginReleases>;

export const releases: Releases = {
  schemaVersion: 1,
  commit: catalog.commit,
  plugins: { base: releaseStates.noTags, mid: releaseStates.noTags, app: releaseStates.behindStable },
};

export const stats = { schemaVersion: 1, commit: catalog.commit, counts: { plugins: 3, skills: 2, agents: 1, hooks: 1, releases: 2 } };

/** Answers fetch: a number is a status, a string is sent as is, anything else as JSON. Unknown files are 404. */
export function serve(files: Record<string, unknown>) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const answer = Object.entries(files).find(([name]) => url.endsWith(`/${name}`))?.[1] ?? 404;
    if (typeof answer === 'number') return new Response('', { status: answer });
    return new Response(typeof answer === 'string' ? answer : JSON.stringify(answer));
  }));
}

/** Every file of the test catalog. */
export const everything: Record<string, unknown> = {
  'index.json': catalog,
  'releases.json': releases,
  'stats.json': stats,
  ...Object.fromEntries(catalog.plugins.flatMap((p) => [[p.readme, `# ${p.name}\n\nThe readme of ${p.name}.\n`], [p.compatibilityBody, '# Compatibility\n\nAny.\n']])),
  'bodies/base.skill.rules.md': '# Rules\n\nDependencies point inward.\n',
  'bodies/mid.agent.worker.md': 'You work with zebras.\n',
  'bodies/app.skill.run-plan.md': '# Run\n\nCoordinates agents.\n',
};
