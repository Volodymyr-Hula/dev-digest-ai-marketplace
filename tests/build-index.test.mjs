import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const builder = fileURLToPath(new URL('../scripts/build-index.mjs', import.meta.url));
let root;
let out;
let template;

const file = (name) => path.join(root, name);
const write = (name, content) => {
  fs.mkdirSync(path.dirname(file(name)), { recursive: true });
  fs.writeFileSync(file(name), typeof content === 'string' ? content : JSON.stringify(content));
};
const remove = (name) => fs.rmSync(file(name), { recursive: true });
const git = (...args) => execFileSync('git', [
  '-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false',
  '-c', 'core.autocrlf=false', ...args,
], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, GIT_COMMITTER_DATE: '2026-01-02T12:00:00Z', GIT_AUTHOR_DATE: '2026-01-02T12:00:00Z' } }).trim();
const commit = () => { git('add', '-A'); git('commit', '-q', '--allow-empty', '-m', 'state'); return git('rev-parse', 'HEAD'); };

const manifest = (name, more = {}) => ({
  name, version: '1.0.0', description: `About ${name}.`, author: { name: 'Someone' }, license: 'MIT',
  repository: 'https://github.com/someone/market', keywords: [name], ...more,
});
const marketplace = (...names) => ({
  name: 'market', description: 'Test plugins.', owner: { name: 'Someone' },
  plugins: names.map((name) => ({ name, source: `./plugins/${name}`, description: 'x' })),
});
const setVersion = (name, version, more = {}) => {
  write(`plugins/${name}/.claude-plugin/plugin.json`, manifest(name, { version, ...more }));
  const changelog = file(`plugins/${name}/CHANGELOG.md`);
  fs.writeFileSync(changelog, fs.readFileSync(changelog, 'utf8').replace('# Changelog\n', `# Changelog\n\n## ${version} — unreleased\n\nNotes of ${version}.\n`));
};

const run = (...args) => {
  const r = spawnSync(process.execPath, [builder, '--root', root, '--out', out, ...args], { encoding: 'utf8' });
  return { code: r.status, output: r.stdout + r.stderr };
};
const read = (name) => JSON.parse(fs.readFileSync(path.join(out, name), 'utf8'));
const builds = () => { const r = run(); assert.equal(r.code, 0, r.output); return r; };
/** The build fails with this message and leaves no output, not even output of an earlier build. */
const fails = (pattern) => {
  fs.mkdirSync(path.join(out, 'bodies'), { recursive: true });
  for (const name of ['index.json', 'releases.json', 'stats.json', 'bodies/old.md']) fs.writeFileSync(path.join(out, name), 'old');
  const { code, output } = run();
  assert.equal(code, 1, output);
  assert.match(output, pattern);
  assert.deepEqual(fs.readdirSync(out), []);
};

// One committed repository, copied for every test: creating it with Git each time is slow.
before(() => {
  template = fs.mkdtempSync(path.join(os.tmpdir(), 'build-index-template-'));
  root = template;
  write('.claude-plugin/marketplace.json', marketplace('base', 'mid', 'app'));
  write('CODEOWNERS', '* @everyone\n/plugins/base/ @base-team\n/plugins/mid/ @mid-team # note\n/plugins/app/ @app-team @lead\n');
  for (const name of ['base', 'mid', 'app']) {
    write(`plugins/${name}/.claude-plugin/plugin.json`, manifest(name));
    write(`plugins/${name}/README.md`, `# ${name}\n`);
    write(`plugins/${name}/CHANGELOG.md`, '# Changelog\n\n## 1.0.0 — unreleased\n\nNotes of 1.0.0.\n');
    write(`plugins/${name}/COMPATIBILITY.md`, '| Needs | Version |\n|---|---|\n| Claude Code | `2.1.0` or newer |\n');
  }
  write('plugins/mid/.claude-plugin/plugin.json', manifest('mid', { dependencies: [{ name: 'base', version: '^1.0.0' }] }));
  write('plugins/app/.claude-plugin/plugin.json', manifest('app', { dependencies: [{ name: 'mid', version: '^1.0.0' }] }));
  write('plugins/base/skills/rules/SKILL.md', '---\nname: rules\ndescription: Rules.\nuser-invocable: false\n---\n\n# Rules\n');
  write('plugins/mid/agents/worker.md', '---\nname: worker\ndescription: >-\n  Works\n  hard.\ntools: Read, Grep\nmaxTurns: 5\n---\nWork.\n');
  write('plugins/app/skills/go/SKILL.md', '---\nname: go\ndescription: Go.\ndisable-model-invocation: true\nargument-hint: "<x>"\n---\nGo.\n');
  write('plugins/app/hooks/hooks.json', { hooks: { PostToolUse: [{ matcher: 'Write', hooks: [{ type: 'command', command: 'node', args: ['x.mjs'] }] }] } });
  git('init', '-q', '-b', 'main');
  commit();
});
after(() => fs.rmSync(template, { recursive: true, force: true, maxRetries: 5 }));
beforeEach(() => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'build-index-'));
  root = path.join(dir, 'repo');
  out = path.join(dir, 'out');
  fs.mkdirSync(out);
  fs.cpSync(template, root, { recursive: true });
});
afterEach(() => fs.rmSync(path.dirname(root), { recursive: true, force: true, maxRetries: 5 }));

test('index, stats and bodies hold what the sources say', () => {
  builds();
  const { plugins, artifacts, marketplace: market, commit: sha } = read('index.json');
  assert.equal(sha, git('rev-parse', 'HEAD'));
  assert.deepEqual(market, { name: 'market', description: 'Test plugins.', owner: 'Someone', repository: 'https://github.com/someone/market' });
  assert.deepEqual(plugins.map((p) => p.name), ['base', 'mid', 'app']);
  const app = plugins[2];
  assert.equal(app.version, '1.0.0');
  assert.equal(app.compatibility, '2.1.0 or newer');
  assert.deepEqual(app.owners, ['@app-team', '@lead']);
  assert.deepEqual(plugins[1].owners, ['@mid-team']);
  assert.deepEqual(app.dependencies, [{ name: 'mid', range: '^1.0.0', direct: true }, { name: 'base', range: '^1.0.0', direct: false }]);
  assert.deepEqual(plugins[0].usedBy, ['mid']);
  assert.deepEqual(app.artifacts, ['app.skill.go', 'app.hook.PostToolUse']);

  const byId = Object.fromEntries(artifacts.map((a) => [a.id, a]));
  assert.equal(byId['base.skill.rules'].invocation, 'model-only');
  assert.equal(byId['app.skill.go'].invocation, 'user-only');
  assert.deepEqual(byId['app.skill.go'].details, { 'argument-hint': '<x>' });
  assert.equal(byId['mid.agent.worker'].description, 'Works hard.');
  assert.deepEqual(byId['mid.agent.worker'].details, { tools: 'Read, Grep', maxTurns: '5' });
  assert.deepEqual(byId['app.hook.PostToolUse'].details, { event: 'PostToolUse', groups: [{ matcher: 'Write', commands: ['node x.mjs'] }] });
  assert.equal('body' in byId['app.hook.PostToolUse'], false);

  assert.equal(fs.readFileSync(path.join(out, 'bodies/base.skill.rules.md'), 'utf8'), '# Rules\n');
  assert.deepEqual(read('stats.json').counts, { plugins: 3, skills: 2, agents: 1, hooks: 1, releases: 0 });
});

test('two builds of one commit give the same files', () => {
  const snapshot = () => Object.fromEntries(fs.readdirSync(out, { recursive: true }).sort()
    .filter((f) => fs.statSync(path.join(out, f)).isFile()).map((f) => [f, fs.readFileSync(path.join(out, f), 'utf8')]));
  builds();
  const first = snapshot();
  builds();
  assert.deepEqual(snapshot(), first);
});

// Each case breaks one thing.
const broken = {
  'broken marketplace JSON': [() => write('.claude-plugin/marketplace.json', '{'), /marketplace\.json:1: cannot read JSON/],
  'broken plugin JSON': [() => write('plugins/app/.claude-plugin/plugin.json', '{'), /plugins\/app\/\.claude-plugin\/plugin\.json:1: cannot read JSON/],
  'manifest name': [() => write('plugins/app/.claude-plugin/plugin.json', manifest('other')), /name "other" differs/],
  'manifest without version': [() => write('plugins/app/.claude-plugin/plugin.json', manifest('app', { version: undefined })), /version is missing or not SemVer/],
  'manifest without description': [() => write('plugins/app/.claude-plugin/plugin.json', manifest('app', { description: 5 })), /description is missing or not a string/],
  'broken frontmatter, with the line': [() => write('plugins/base/skills/rules/SKILL.md', '---\nname: rules\ndescription: a: b: c\n---\nx\n'), /rules\/SKILL\.md:3: cannot read frontmatter/],
  'no frontmatter': [() => write('plugins/base/skills/rules/SKILL.md', '# Rules\n'), /no frontmatter/],
  'frontmatter without description': [() => write('plugins/base/skills/rules/SKILL.md', '---\nname: rules\n---\nx\n'), /description is missing/],
  'wrong type in frontmatter': [() => write('plugins/mid/agents/worker.md', '---\nname: worker\ndescription: d\nmaxTurns: many\n---\nx\n'), /worker\.md:4: maxTurns must be a positive number/],
  'skill name differs from its folder': [() => write('plugins/base/skills/rules/SKILL.md', '---\nname: rule\ndescription: d\n---\nx\n'), /name "rule" differs from "rules"/],
  'empty component': [() => write('plugins/base/skills/rules/SKILL.md', '---\nname: rules\ndescription: d\n---\n'), /no text after the frontmatter/],
  'skill folder without SKILL.md': [() => write('plugins/base/skills/empty/notes.md', 'x'), /empty\/SKILL\.md:1: file is missing/],
  'no README': [() => remove('plugins/app/README.md'), /README\.md:1: file is missing/],
  'no CHANGELOG': [() => remove('plugins/app/CHANGELOG.md'), /CHANGELOG\.md:1: file is missing/],
  'no COMPATIBILITY': [() => remove('plugins/app/COMPATIBILITY.md'), /COMPATIBILITY\.md:1: file is missing/],
  'no Claude Code row': [() => write('plugins/app/COMPATIBILITY.md', '# Compatibility\n'), /no "Claude Code" row/],
  'no owner': [() => write('CODEOWNERS', '* @everyone\n'), /no owner for \/plugins\/app\//],
  'unknown dependency': [() => write('plugins/app/.claude-plugin/plugin.json', manifest('app', { dependencies: ['ghost'] })), /"ghost" is not in this marketplace/],
  'range that rejects the current version': [() => write('plugins/app/.claude-plugin/plugin.json', manifest('app', { dependencies: [{ name: 'mid', version: '^2.0.0' }] })), /"mid" \^2\.0\.0 does not accept the current version 1\.0\.0/],
  'dependency cycle': [() => write('plugins/base/.claude-plugin/plugin.json', manifest('base', { dependencies: ['app'] })), /dependency cycle: base -> app -> mid -> base/],
  'folder of an unsupported kind': [() => write('plugins/app/commands/x.md', 'x'), /plugins\/app\/commands:1: the catalog cannot show/],
  'manifest field with components': [() => write('plugins/app/.claude-plugin/plugin.json', manifest('app', { mcpServers: {} })), /components set by "mcpServers"/],
  'hook without a command': [() => write('plugins/app/hooks/hooks.json', { hooks: { Stop: [{ hooks: [{ type: 'prompt' }] }] } }), /hook "Stop"/],
  'hook with a matcher that is not text': [() => write('plugins/app/hooks/hooks.json', { hooks: { Stop: [{ matcher: { a: 1 }, hooks: [{ type: 'command', command: 'x' }] }] } }), /hook "Stop"/],
  'hook with an argument that is not text': [() => write('plugins/app/hooks/hooks.json', { hooks: { Stop: [{ hooks: [{ type: 'command', command: 'x', args: [{}] }] }] } }), /hook "Stop"/],
  'no changelog section for the current version': [() => write('plugins/app/CHANGELOG.md', '# Changelog\n\n## 0.9.0\n\nOld.\n'), /no section for version 1\.0\.0/],
  'source outside the repository': [() => write('.claude-plugin/marketplace.json', { ...marketplace('base'), plugins: [{ name: 'base', source: '../base' }] }), /must be a folder of this repository/],
};
for (const [name, [breakIt, message]] of Object.entries(broken)) {
  test(`fails: ${name}`, () => { breakIt(); fails(message); });
}

test('every problem is reported, not only the first', () => {
  remove('plugins/app/README.md');
  remove('plugins/mid/README.md');
  const { output } = run();
  assert.match(output, /plugins\/mid\/README\.md:1/);
  assert.match(output, /plugins\/app\/README\.md:1/);
});

test('releases: no tags', () => {
  builds();
  assert.deepEqual(read('releases.json').plugins.app, {
    current: '1.0.0', currentReleased: false, latest: null, stable: null, unreleasedNotes: 'Notes of 1.0.0.', releases: [],
  });
});

test('releases: 1.0.0 is tagged and current', () => {
  const sha = git('rev-parse', 'HEAD');
  git('tag', '-a', 'app--v1.0.0', '-m', 'app 1.0.0');
  commit();
  builds();
  assert.deepEqual(read('releases.json').plugins.app, {
    current: '1.0.0', currentReleased: true, latest: '1.0.0', stable: null, unreleasedNotes: null,
    releases: [{ version: '1.0.0', tag: 'app--v1.0.0', commit: sha, date: '2026-01-02', notes: 'Notes of 1.0.0.' }],
  });
  assert.equal(read('stats.json').counts.releases, 1);
});

const releaseTwo = () => {
  for (const name of ['base', 'mid', 'app']) git('tag', `${name}--v1.0.0`);
  git('branch', 'stable');
  setVersion('app', '1.1.0', { dependencies: [{ name: 'mid', version: '^1.0.0' }] });
  commit();
  git('tag', 'app--v1.1.0');
};

test('releases: 1.1.0 is latest and stable stays on 1.0.0', () => {
  releaseTwo();
  builds();
  const { app, base } = read('releases.json').plugins;
  assert.deepEqual([app.current, app.currentReleased, app.latest, app.stable], ['1.1.0', true, '1.1.0', '1.0.0']);
  assert.deepEqual(app.releases.map((r) => [r.version, r.notes]), [['1.1.0', 'Notes of 1.1.0.'], ['1.0.0', 'Notes of 1.0.0.']]);
  assert.equal(base.stable, '1.0.0');
});

test('releases: main is ahead of the latest release', () => {
  releaseTwo();
  setVersion('app', '1.10.0-rc.1', { dependencies: ['mid'] });
  commit();
  git('tag', 'app--v1.10.0-rc.1');
  setVersion('app', '1.10.0', { dependencies: ['mid'] });
  commit();
  builds();
  const { app } = read('releases.json').plugins;
  assert.deepEqual([app.current, app.currentReleased, app.latest, app.unreleasedNotes], ['1.10.0', false, '1.1.0', 'Notes of 1.10.0.']);
  assert.deepEqual(app.releases.map((r) => r.version), ['1.10.0-rc.1', '1.1.0', '1.0.0']);
});

test('origin/stable wins over a local branch, a plugin missing there has no stable version', () => {
  releaseTwo();
  const old = git('rev-parse', 'stable');
  git('branch', '-f', 'stable', 'HEAD');
  git('update-ref', 'refs/remotes/origin/stable', old);
  builds();
  assert.equal(read('releases.json').plugins.app.stable, '1.0.0');

  git('checkout', '-q', '--orphan', 'other');
  remove('plugins/app');
  commit();
  git('update-ref', 'refs/remotes/origin/stable', git('rev-parse', 'HEAD'));
  git('checkout', '-q', 'main');
  builds();
  assert.equal(read('releases.json').plugins.app.stable, null);
});

test('a release made before the plugin folder moved, and a version with build metadata', () => {
  git('tag', 'app--v1.0.0');
  setVersion('app', '1.0.1+b1', { dependencies: ['mid'] });
  commit();
  git('tag', 'app--v1.0.1+b1');
  git('mv', 'plugins/app', 'plugins/moved');
  const market = marketplace('base', 'mid', 'app');
  market.plugins[2].source = './plugins/moved';
  write('.claude-plugin/marketplace.json', market);
  write('CODEOWNERS', fs.readFileSync(file('CODEOWNERS'), 'utf8').replace('/plugins/app/', '/plugins/moved/'));
  commit();
  builds();
  assert.deepEqual(read('releases.json').plugins.app.releases.map((r) => r.version), ['1.0.1+b1', '1.0.0']);
});

test('a heading inside nested code fences does not end the notes', () => {
  const notes = '````md\n```\n## 0.1.0\n```\n## 0.2.0\n````\n\nThe end.';
  write('plugins/app/CHANGELOG.md', `# Changelog\n\n## 1.0.0\n\n${notes}\n`);
  builds();
  assert.equal(read('releases.json').plugins.app.unreleasedNotes, notes);
});

test('runs when started through a linked folder', () => {
  const link = path.join(path.dirname(root), 'linked');
  fs.symlinkSync(path.dirname(builder), link, 'junction');
  const r = spawnSync(process.execPath, [path.join(link, 'build-index.mjs'), '--root', root, '--out', out], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ok: 3 plugins/);
});

test('fails: tag version differs from plugin.json at the tag', () => {
  git('tag', 'app--v2.0.0');
  fails(/tag app--v2\.0\.0:1: plugin\.json at this tag has version 1\.0\.0/);
});

test('fails: tag version is not SemVer', () => {
  git('tag', 'app--v1');
  fails(/tag app--v1:1: version is not SemVer/);
});

test('fails: released version without a changelog section', () => {
  git('tag', 'app--v1.0.0');
  setVersion('app', '1.1.0', { dependencies: ['mid'] });
  write('plugins/app/CHANGELOG.md', '# Changelog\n\n## 1.1.0\n\nNew.\n');
  commit();
  fails(/no section for version 1\.0\.0/);
});

test('fails: stable holds a version without a tag', () => {
  git('branch', 'stable');
  fails(/branch stable:1: app 1\.0\.0 has no release tag/);
});

test('fails: shallow clone', () => {
  commit();
  const full = root;
  root = path.join(path.dirname(full), 'shallow');
  execFileSync('git', ['clone', '-q', '--depth', '1', pathToFileURL(full).href, root], { stdio: 'ignore' });
  fails(/shallow clone/);
  root = full;
});

test('tags of removed plugins and other tags are skipped', () => {
  git('tag', 'gone--v1.0.0');
  git('tag', 'v5');
  const { output } = builds();
  assert.match(output, /warning: tag gone--v1\.0\.0/);
  assert.equal(read('stats.json').counts.releases, 0);
});
