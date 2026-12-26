import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const checker = fileURLToPath(new URL('../scripts/check-plugins.mjs', import.meta.url));
let root;

const write = (file, content) => {
  const p = path.join(root, file);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, typeof content === 'string' ? content : JSON.stringify(content));
};
const check = (...args) => {
  const r = spawnSync(process.execPath, [checker, '--root', root, ...args], { encoding: 'utf8' });
  return { code: r.status, output: r.stdout + r.stderr };
};
const fails = (pattern) => {
  const { code, output } = check();
  assert.equal(code, 1, output);
  assert.match(output, pattern);
};

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-plugins-'));
  write('.claude-plugin/marketplace.json', {
    plugins: [{ name: 'base', source: './plugins/base' }, { name: 'app', source: './plugins/app' }],
  });
  write('plugins/base/.claude-plugin/plugin.json', { name: 'base', version: '1.0.0' });
  write('plugins/base/skills/rules/SKILL.md', '# Rules\n');
  write('plugins/app/.claude-plugin/plugin.json', { name: 'app', version: '1.0.0', dependencies: [{ name: 'base', version: '^1.0.0' }] });
  write('plugins/app/agents/worker.md', 'Use `base:rules`.\n');
  write('plugins/app/skills/go/SKILL.md', 'Run `node "${CLAUDE_SKILL_DIR}/scripts/x.mjs"`. See [notes](references/notes.md) and app:worker.\n');
  write('plugins/app/skills/go/scripts/x.mjs', '');
  write('plugins/app/skills/go/references/notes.md', '```md\n[placeholder](missing.md)\n```\n');
  write('plugins/base/evals/one/prompt.md', 'Do it\n');
  write('plugins/base/evals/one/graders/crit-a.md', '---\ntype: regex\npattern: ok\n---\n');
  write('evals/chain/prompt.md', '---\nplugins: ["../../plugins/base", "../../plugins/app"]\n---\n\nAsk app:worker\n');
  write('evals/chain/graders/crit-a.md', '---\ntype: regex\npattern: ok\n---\n');
  write('evals/_fixture/README.md', 'Not a case.\n');
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

test('a valid marketplace passes', () => {
  const { code, output } = check();
  assert.equal(code, 0, output);
});

test('manifest name differs from the marketplace entry', () => {
  write('plugins/base/.claude-plugin/plugin.json', { name: 'other', version: '1.0.0' });
  fails(/differs from marketplace entry/);
});

test('version repeated in the marketplace entry', () => {
  write('.claude-plugin/marketplace.json', { plugins: [{ name: 'base', source: './plugins/base', version: '1.0.0' }] });
  fails(/repeats version/);
});

test('dependency missing from the marketplace', () => {
  write('plugins/base/.claude-plugin/plugin.json', { name: 'base', version: '1.0.0', dependencies: ['ghost'] });
  fails(/"ghost" is not in this marketplace/);
});

test('project-specific text, except in provenance files', () => {
  write('plugins/base/NOTICE.md', 'Extracted from DevDigest.\n');
  assert.equal(check().code, 0);
  write('plugins/base/README.md', 'line one\nFor @devdigest/shared only.\n');
  fails(/plugins\/base\/README\.md:2: project-specific text/);
});

test('secrets, absolute paths and connector names', () => {
  // Assembled at run time so that this file holds nothing that looks like a secret or a home folder.
  const cases = [
    [`token ${'ghp_'}${'a'.repeat(36)}`, /looks like a secret/],
    [`see C:${'\\'}work\\repo`, /absolute path/],
    [`see ${['', 'home', 'someone', 'repo'].join('/')}`, /absolute path/],
    ['ask Context7', /connector/],
  ];
  for (const [content, pattern] of cases) {
    write('plugins/base/README.md', `${content}\n`);
    fails(pattern);
  }
});

test('URLs and API routes are not absolute paths', () => {
  write('plugins/base/README.md', 'https://example.com/home/page/ and `/api/users/:id`\n');
  const { code, output } = check();
  assert.equal(code, 0, output);
});

test('reference to an unknown component', () => {
  write('plugins/app/agents/worker.md', 'Use base:missing.\n');
  fails(/unknown component base:missing/);
});

test('reference to a plugin that is not a dependency', () => {
  write('plugins/base/skills/rules/SKILL.md', 'Ask app:worker.\n');
  fails(/app is not a dependency of base/);
});

test('missing path and path that leaves the plugin', () => {
  write('plugins/app/skills/go/SKILL.md', '[a](nope.md)\n');
  fails(/path does not exist: nope\.md/);
  write('plugins/app/skills/go/SKILL.md', '[a](../../../base/README.md)\n');
  fails(/path leaves the plugin/);
  write('plugins/app/skills/go/SKILL.md', '`${CLAUDE_SKILL_DIR}/scripts/nope.mjs`\n');
  fails(/path does not exist: scripts\/nope\.mjs/);
});

test('eval case without a grader, without a critical one or with an unknown type', () => {
  write('plugins/base/evals/two/prompt.md', 'Do it\n');
  fails(/eval case has no grader/);
  write('plugins/base/evals/two/graders/a.md', '---\ntype: regex\n---\n');
  fails(/no critical grader/);
  write('plugins/base/evals/two/graders/crit-a.md', '---\ntype: magic\n---\n');
  fails(/unknown grader type: magic/);
});

test('evals inside a plugin with dependencies, which would run without the plugin', () => {
  write('plugins/app/evals/one/prompt.md', 'Do it\n');
  write('plugins/app/evals/one/graders/crit-a.md', '---\ntype: regex\n---\n');
  fails(/plugins\/app\/evals:1: a plugin with dependencies/);
});

test('shared case that does not load every plugin', () => {
  write('evals/chain/prompt.md', '---\nplugins: ["../../plugins/app"]\n---\n\nDo it\n');
  fails(/evals\/chain\/prompt\.md:1: case does not load base/);
  write('evals/chain/prompt.md', 'Do it\n');
  fails(/case does not load app/);
});

test('frontmatter value that breaks the YAML of a case', () => {
  write('plugins/base/evals/one/prompt.md', '---\ndescription: Small and cheap: does it work?\n---\n\nDo it\n');
  fails(/quote this value/);
  write('plugins/base/evals/one/prompt.md', '---\ndescription: "Small and cheap: does it work?"\n---\n\nDo it\n');
  assert.equal(check().code, 0);
});

test('shared evals are checked for text, too', () => {
  write('evals/chain/prompt.md', '---\nplugins: ["../../plugins/base", "../../plugins/app"]\n---\n\nAsk app:nobody\n');
  fails(/unknown component app:nobody/);
});

test('only the named plugins are checked', () => {
  write('plugins/base/README.md', 'DevDigest\n');
  assert.equal(check('app').code, 0);
  assert.equal(check('base').code, 1);
  assert.equal(check('ghost').code, 1);
});
