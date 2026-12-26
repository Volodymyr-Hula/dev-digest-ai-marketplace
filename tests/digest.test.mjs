import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const digest = fileURLToPath(new URL('../plugins/sdd-engineering/skills/workflow-retro/scripts/digest.mjs', import.meta.url));
let tmp;

const lines = (file, items) => {
  const p = path.join(tmp, file);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, items.map((i) => JSON.stringify(i)).join('\n') + '\n');
};
const step = (ts, session_id, stage, actor, extra = {}) => ({
  ts, session_id, branch: 'feat', head: 'abc1234', stage, actor, agent_id: null, tool_use_id: null, in_agent_id: null,
  plugin: 'sdd-engineering', plugin_version: '1.0.0', ...extra,
});
const reply = (timestamp, id, text, out) => ({
  type: 'assistant', timestamp, message: { id, model: 'm', content: [{ type: 'text', text }], usage: { input_tokens: 10, cache_read_input_tokens: 5, output_tokens: out } },
});
const run = (slug = 'demo') => {
  const r = spawnSync(process.execPath, [digest, path.join(tmp, 'spec', slug, 'ledger.jsonl')], {
    encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECTS_DIR: path.join(tmp, 'projects') },
  });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
};

beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'digest-'));
  lines('spec/demo/ledger.jsonl', [
    step('2026-01-01T10:00:00Z', 's1', 'spec', 'main'),
    step('2026-01-01T10:05:00Z', 's1', 'spec', 'main'),
    step('2026-01-01T10:10:00Z', 's1', 'plan', 'sdd-engineering:implementation-planner', { agent_id: 'p1' }),
    step('2026-01-01T10:12:00Z', 's1', 'plan', 'sdd-engineering:implementation-planner', { in_agent_id: 'p1' }),
    step('2026-01-01T12:00:00Z', 's2', 'implement', 'sdd-engineering:implementer', { tool_use_id: 'tu9', plugin_version: '1.1.0' }),
    step('2026-01-01T12:30:00Z', 's2', 'test', 'sdd-engineering:test-writer', { agent_id: 'gone', plugin_version: '1.1.0' }),
    step('2026-01-01T13:00:00Z', 's3', 'review', 'sdd-engineering:plan-verifier', { agent_id: 'v1', plugin_version: '1.1.0' }),
  ]);
  lines('spec/other/ledger.jsonl', [step('2026-01-01T12:10:00Z', 's2', 'implement', 'sdd-engineering:implementer')]);
  // The two sessions ran in different working directories; s3 has no transcript any more.
  lines('projects/one/s1.jsonl', [
    { type: 'user', timestamp: '2026-01-01T09:59:00Z', message: { content: 'write a spec' } },
    reply('2026-01-01T10:20:00Z', 'm1', 'done', 7),
  ]);
  lines('projects/one/s1/subagents/agent-p1.jsonl', [
    reply('2026-01-01T10:10:00Z', 'm2', 'exploring', 100),
    reply('2026-01-01T10:15:00Z', 'm3', '```json\n{"status":"WRITTEN"}\n```', 50),
  ]);
  lines('projects/two/s2.jsonl', [reply('2026-01-01T12:00:00Z', 'm4', 'ok', 3), reply('2026-01-01T12:40:00Z', 'm5', 'ok', 3)]);
  lines('projects/two/s2/subagents/agent-i1.jsonl', [
    reply('2026-01-01T12:01:00Z', 'm6', '```json\n{"status":"PARTIAL","status_reason":"no check command"}\n```', 20),
  ]);
  lines('projects/two/s2/subagents/agent-i1.meta.json', [{ toolUseId: 'tu9' }]);
});
afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }));

test('metrics come from transcripts found by session id in any project folder', () => {
  const d = run();
  assert.equal(d.feature, 'demo');
  const plan = d.runs.find((r) => r.stage === 'plan');
  assert.deepEqual([plan.tokens_in, plan.tokens_out, plan.duration_ms, plan.status, plan.edits], [30, 150, 300_000, 'WRITTEN', 1]);
  const implement = d.runs.find((r) => r.stage === 'implement');
  assert.deepEqual([implement.agent_id, implement.status, implement.tokens_out], ['i1', 'PARTIAL', 20]);
  // Subagents 150 + 20, sessions 7 + 6.
  assert.equal(d.totals.tokens_out, 183);
  assert.equal(d.sessions.find((s) => s.session_id === 's1').user_prompts, 1);
});

test('edits of the spec in one session are one run', () => {
  const spec = run().runs.filter((r) => r.stage === 'spec');
  assert.equal(spec.length, 1);
  assert.deepEqual([spec[0].edits, spec[0].duration_ms], [2, 300_000]);
});

test('missing transcripts are reported, not guessed', () => {
  const d = run();
  assert.deepEqual(d.workflow.expired, ['s3']);
  assert.equal(d.runs.find((r) => r.stage === 'review').transcript, 'missing');
  assert.equal(d.runs.find((r) => r.stage === 'test').transcript, 'missing');
});

test('without transcripts tokens are unknown, not zero', () => {
  fs.rmSync(path.join(tmp, 'projects'), { recursive: true });
  const { totals } = run();
  assert.deepEqual([totals.tokens_in, totals.tokens_out, totals.tokens_incomplete], [null, null, true]);
  assert.deepEqual([totals.sessions, totals.runs], [3, 5]);
});

test('some missing transcripts make the token totals incomplete', () => {
  assert.equal(run().totals.tokens_incomplete, true);
  lines('spec/whole/ledger.jsonl', [step('2026-01-01T10:10:00Z', 's1', 'plan', 'sdd-engineering:implementation-planner', { agent_id: 'p1' })]);
  assert.equal(run('whole').totals.tokens_incomplete, false);
  assert.equal(run('whole').totals.tokens_out, 157);
});

test('only stages of this workflow are expected', () => {
  assert.deepEqual(run().workflow.missing_stages, []);
  assert.deepEqual(run('other').workflow.missing_stages, ['spec', 'plan', 'test', 'review']);
});

test('plugin versions and shared sessions are visible', () => {
  const d = run();
  assert.deepEqual(d.plugin_versions, ['sdd-engineering@1.0.0', 'sdd-engineering@1.1.0']);
  assert.deepEqual(d.sessions.find((s) => s.session_id === 's2').shared_with, ['other']);
  assert.deepEqual(d.excerpts.map((e) => e.text), ['PARTIAL · no check command']);
});

test('a missing ledger is a usage error', () => {
  assert.equal(spawnSync(process.execPath, [digest, path.join(tmp, 'nope.jsonl')]).status, 2);
});
