import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../plugins/sdd-engineering/hooks/ledger.mjs', import.meta.url));
let tmp;
let repo;
let hook;

const write = (file, content) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();
const raw = (input) => {
  const r = spawnSync(process.execPath, [hook], { input, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, '');
};
const run = (event) => raw(JSON.stringify({ session_id: 's1', cwd: repo, tool_use_id: 'tu1', ...event }));
const agent = (subagent_type, prompt, extra = {}) =>
  run({ tool_name: 'Agent', tool_input: { subagent_type, prompt }, tool_response: { agentId: 'a1' }, ...extra });
const ledger = (slug = 'demo') => {
  const file = path.join(repo, 'spec', slug, 'ledger.jsonl');
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];
};

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-'));
  repo = path.join(tmp, 'repo');
  hook = path.join(tmp, 'plugin', 'hooks', 'ledger.mjs');
  write(hook, fs.readFileSync(source, 'utf8'));
  write(path.join(tmp, 'plugin', '.claude-plugin', 'plugin.json'), JSON.stringify({ name: 'sdd-engineering', version: '9.8.7' }));
  for (const slug of ['demo', 'other']) {
    write(path.join(repo, 'spec', slug, 'spec.md'), '<!-- spec-creator -->\n# Spec\n');
    write(path.join(repo, 'spec', slug, 'plan.md'), '<!-- planner-plan -->\r\n# Plan\r\n');
  }
  write(path.join(repo, 'docs', 'plan.md'), '# Somebody else\'s plan\n');
  execFileSync('git', ['init', '-q', '-b', 'feat', repo]);
  git('-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '--allow-empty', '-m', 'init');
});
afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }));

test('each workflow agent gets its stage', () => {
  const stages = {
    'sdd-engineering:implementation-planner': 'plan',
    'sdd-engineering:implementer': 'implement',
    'sdd-engineering:test-writer': 'test',
    'sdd-engineering:plan-verifier': 'review',
    'architecture-review:architecture-reviewer': 'review',
    'research-tools:researcher': 'support',
    Explore: 'support',
  };
  for (const name of Object.keys(stages)) agent(name, 'Work on spec/demo/plan.md.');
  assert.deepEqual(ledger().map((e) => [e.actor, e.stage]), Object.entries(stages));
});

test('a line holds ids, git state and the version of the plugin that ran, and nothing private', () => {
  agent('sdd-engineering:implementer', 'Secret words. Plan: `spec/demo/plan.md`, task T-001');
  const [entry] = ledger();
  assert.deepEqual(Object.keys(entry), ['ts', 'session_id', 'branch', 'head', 'stage', 'actor', 'agent_id', 'tool_use_id', 'in_agent_id', 'plugin', 'plugin_version']);
  assert.equal(entry.branch, 'feat');
  assert.equal(entry.head, git('rev-parse', '--short', 'HEAD'));
  assert.equal(entry.agent_id, 'a1');
  assert.equal(entry.in_agent_id, null);
  assert.equal(entry.plugin, 'sdd-engineering');
  assert.equal(entry.plugin_version, '9.8.7');
  const text = fs.readFileSync(path.join(repo, 'spec', 'demo', 'ledger.jsonl'), 'utf8');
  assert.doesNotMatch(text, /Secret|T-001|cwd/);
  assert.ok(!text.includes(path.basename(tmp)), 'no absolute path');
});

test('the shipped plugin reports its own manifest version', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../plugins/sdd-engineering/.claude-plugin/plugin.json', import.meta.url), 'utf8'));
  hook = source;
  agent('sdd-engineering:implementer', 'spec/demo/plan.md');
  assert.equal(ledger()[0].plugin_version, manifest.version);
});

test('writing spec.md is the spec stage', () => {
  run({ tool_name: 'Write', tool_input: { file_path: path.join(repo, 'spec', 'demo', 'spec.md') } });
  run({ tool_name: 'Edit', tool_input: { file_path: 'spec/demo/spec.md' } });
  assert.deepEqual(ledger().map((e) => [e.stage, e.actor]), [['spec', 'main'], ['spec', 'main']]);
});

test('plan.md counts for the planner, not for run-plan ticking tasks', () => {
  const tool_input = { file_path: path.join(repo, 'spec', 'demo', 'plan.md') };
  run({ tool_name: 'Edit', tool_input });
  assert.equal(ledger().length, 0);
  run({ tool_name: 'Write', tool_input, agent_id: 'p1', agent_type: 'sdd-engineering:implementation-planner' });
  const [entry] = ledger();
  assert.deepEqual([entry.stage, entry.actor, entry.in_agent_id], ['plan', 'sdd-engineering:implementation-planner', 'p1']);
});

test('nothing is recorded without a marked file', () => {
  agent('sdd-engineering:implementer', 'No path here');
  agent('sdd-engineering:implementer', 'See docs/plan.md and spec/missing/plan.md');
  run({ tool_name: 'Write', tool_input: { file_path: path.join(repo, 'docs', 'plan.md') } });
  run({ tool_name: 'Write', tool_input: { file_path: path.join(repo, 'src', 'a.ts') } });
  assert.equal(ledger().length, 0);
  assert.ok(!fs.existsSync(path.join(repo, 'docs', 'ledger.jsonl')));
});

test('two features keep separate ledgers', () => {
  agent('sdd-engineering:implementer', 'spec/demo/plan.md');
  agent('sdd-engineering:implementer', 'spec/other/plan.md');
  assert.equal(ledger('demo').length, 1);
  assert.equal(ledger('other').length, 1);
});

test('absolute and backslash paths in a prompt', { skip: process.platform !== 'win32' && 'Windows paths' }, () => {
  agent('sdd-engineering:implementer', `Plan: ${path.join(repo, 'spec', 'demo', 'plan.md')}`);
  agent('sdd-engineering:implementer', 'Plan: spec\\demo\\plan.md');
  agent('sdd-engineering:implementer', `Plan: "${repo.replaceAll('\\', '/')}/spec/demo/plan.md"`);
  assert.equal(ledger().length, 3);
});

test('a quoted path with a space', () => {
  write(path.join(repo, 'my specs', 'demo', 'plan.md'), '<!-- planner-plan -->\n');
  agent('sdd-engineering:implementer', 'Plan: `my specs/demo/plan.md`');
  assert.ok(fs.existsSync(path.join(repo, 'my specs', 'demo', 'ledger.jsonl')));
});

test('a path outside the project is ignored', () => {
  const outside = path.join(tmp, 'elsewhere', 'demo');
  write(path.join(outside, 'plan.md'), '<!-- planner-plan -->\n');
  agent('sdd-engineering:implementer', '../elsewhere/demo/plan.md');
  assert.ok(!fs.existsSync(path.join(outside, 'ledger.jsonl')));
});

test('a session started in a subfolder still finds the feature', () => {
  fs.mkdirSync(path.join(repo, 'src'));
  agent('sdd-engineering:implementer', 'spec/demo/plan.md', { cwd: path.join(repo, 'src') });
  assert.equal(ledger().length, 1);
});

test('broken input, no git and no manifest never fail', () => {
  raw('');
  raw('{ not json');
  raw('null');
  run({ tool_name: 'Agent' });
  run({ tool_name: 'Bash', tool_input: { command: 'cat spec/demo/plan.md' } });
  assert.equal(ledger().length, 0);

  fs.rmSync(path.join(repo, '.git'), { recursive: true, force: true });
  fs.rmSync(path.join(tmp, 'plugin', '.claude-plugin'), { recursive: true });
  agent('sdd-engineering:implementer', 'spec/demo/plan.md');
  const [entry] = ledger();
  assert.deepEqual([entry.branch, entry.head, entry.plugin, entry.plugin_version], [null, null, null, null]);
});
