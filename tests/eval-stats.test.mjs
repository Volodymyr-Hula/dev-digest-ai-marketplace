import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { collect, compare, costPerSuccess, gate, median, MARKETPLACE_PLUGINS, merge, permutationTest, readTrace } from '../scripts/eval-stats.mjs';

const jsonl = (...events) => events.map((e) => JSON.stringify(e)).join('\n');
const init = (plugins = MARKETPLACE_PLUGINS, plugin_errors) => ({ type: 'system', subtype: 'init', plugins: plugins.map((name) => ({ name })), plugin_errors });
const trace = jsonl(
  init(),
  { type: 'assistant', message: { id: 'm1', content: [{ type: 'text', text: 'a' }] } },
  { type: 'assistant', message: { id: 'm1', content: [{ type: 'tool_use', id: 't1', name: 'Agent' }] } },
  { type: 'assistant', parent_tool_use_id: 't1', message: { id: 'm2', content: [{ type: 'tool_use', id: 't2', name: 'Read' }] } },
  { type: 'assistant', message: { id: 'm3', content: [{ type: 'text', text: 'done' }] } },
  { type: 'result', modelUsage: {
    sonnet: { inputTokens: 10, outputTokens: 20, cacheReadInputTokens: 300, cacheCreationInputTokens: 40 },
    opus: { inputTokens: 1, outputTokens: 2, cacheReadInputTokens: 3, cacheCreationInputTokens: 4 },
  } },
);
const good = { costUsd: 1, judgeCostUsd: 0.1, durationSeconds: 10, turns: 3, error: null, tracePath: 'good', graders: [{ name: 'a', passed: true }] };
const read = (p) => ({ good: trace, unloaded: jsonl(init([], [{ plugin: 'sdd-engineering@inline', type: 'dependency-unsatisfied' }])), partly: jsonl(init(['sdd-engineering'])) })[p] ?? null;
const one = (run) => collect({ cases: [{ name: 'c', arms: { with: [{ ...good, ...run }] } }] }, read).cases[0].runs[0];
const run = (graders, extra = {}) => ({ invalid: null, error: null, costUsd: 1, durationSeconds: 1, graders: Object.entries(graders).map(([name, passed]) => ({ name, passed })), ...extra });

test('trace: tokens per model, unique messages and tool calls, subagents included', () => {
  const t = readTrace(trace);
  assert.deepEqual(t.tokens, { input: 11, output: 22, cacheRead: 303, cacheWrite: 44 });
  assert.equal(t.models.opus.output, 2);
  assert.deepEqual([t.apiCalls, t.toolCalls], [3, 2]);
});

test('a run without the plugins says nothing about them', () => {
  assert.equal(one({}).invalid, null);
  assert.match(one({ tracePath: 'unloaded' }).invalid, /dependency-unsatisfied/);
  assert.match(one({ tracePath: 'partly' }).invalid, /not loaded: engineering-paved-path/);
  assert.match(one({ tracePath: 'gone' }).invalid, /--keep-temp/);
  assert.match(one({ skippedPaidGraders: true }).invalid, /ceiling/);
  assert.match(one({ error: 'exit 1: sandbox required but unavailable' }).invalid, /sandbox/);
});

test('judge calls are taken out of the cost of a run', () => {
  const r = one({ costUsd: 1, judgeCostUsd: 0.25 });
  assert.deepEqual([r.costUsd, r.judgeCostUsd], [0.75, 0.25]);
});

test('a turn limit is a result of the plugin, not an invalid run', () => {
  const r = one({ error: 'hit max turns', graders: [{ name: 'a', passed: false }] });
  assert.equal(r.invalid, null);
  assert.equal(r.error, 'hit max turns');
});

test('gate: critical graders always, others in two of three runs', () => {
  const status = (...runs) => gate({ name: 'c', runs }).status;
  const ok = run({ 'crit-a': true, b: true });
  assert.equal(status(ok, ok, run({ 'crit-a': true, b: false })), 'PASS');
  assert.equal(status(ok, run({ 'crit-a': true, b: false }), run({ 'crit-a': true, b: false })), 'FAIL');
  assert.equal(status(ok, ok, run({ 'crit-a': false, b: true })), 'FAIL');
  assert.equal(status(ok), 'PASS');
  assert.equal(status(run({ 'crit-a': true, b: false })), 'REPEAT');
  assert.equal(status(run({ 'crit-a': false, b: true })), 'FAIL');
  assert.equal(status(run({}, { invalid: 'x' })), 'INVALID');
  assert.equal(status(run({}, { invalid: 'x' }), ok), 'PASS');
});

test('cost per successful workflow counts failed and invalid runs', () => {
  const runs = [run({ a: true }), run({ a: true }), run({ a: false }, { costUsd: 3 }), run({}, { invalid: 'x', costUsd: 0.5 })];
  assert.deepEqual(costPerSuccess(runs), { runs: 4, successes: 2, spent: 5.5, costPerSuccess: 2.75 });
  assert.equal(costPerSuccess([run({ a: false })]).costPerSuccess, null);
});

test('median', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 2, 3]), 2.5);
  assert.equal(median([]), null);
});

test('permutation test gives exact values', () => {
  // Complete separation of 5 and 5: one arrangement in C(10,5) = 252.
  assert.equal(permutationTest([10, 11, 12, 13, 14], [1, 2, 3, 4, 5]), 1 / 252);
  assert.equal(permutationTest([1, 1], [1, 1]), 1);
  // Sums of two out of {1,2,3,4}: 3 4 5 5 6 7; at most 3 is one of six.
  assert.equal(permutationTest([3, 4], [1, 2]), 1 / 6);
});

test('an effect needs at least 10 percent and p below 0.05', () => {
  const runs = (...v) => v.map((costUsd) => run({ a: true }, { costUsd }));
  assert.equal(compare(runs(10, 11, 12, 13, 14), runs(6, 7, 8, 9, 9.5), 'costUsd').verdict, 'EFFECT');
  assert.equal(compare(runs(10, 10.1, 10.2, 10.3, 10.4), runs(9.5, 9.6, 9.7, 9.8, 9.9), 'costUsd').verdict, 'WITHIN-NOISE');
  assert.equal(compare(runs(5, 20, 6, 18, 12), runs(4, 19, 7, 15, 9), 'costUsd').verdict, 'WITHIN-NOISE');
  assert.equal(compare(runs(10, 11), runs(1, 2), 'costUsd').verdict, 'NOT-ENOUGH-RUNS');
});

test('runs of one case from several files are joined', () => {
  const file = (n) => ({ cases: [{ name: 'c', runs: [run({ a: true }, { costUsd: n })] }] });
  assert.deepEqual(merge([file(1), file(2)])[0].runs.map((r) => r.costUsd), [1, 2]);
});

test('command line: collect writes numbers only and the exit code follows the gate', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eval-stats-'));
  try {
    const file = (n) => path.join(dir, n);
    fs.writeFileSync(file('trace.jsonl'), trace);
    const result = (passed) => ({ cases: [{ name: 'c', arms: { with: [{ ...good, tracePath: file('trace.jsonl'), graders: [{ name: 'crit-a', passed }] }] } }] });
    const cli = fileURLToPath(new URL('../scripts/eval-stats.mjs', import.meta.url));
    for (const [passed, code] of [[true, 0], [false, 1]]) {
      fs.writeFileSync(file('r.json'), JSON.stringify(result(passed)));
      const r = spawnSync(process.execPath, [cli, 'collect', file('r.json'), '--out', file('out.json')], { encoding: 'utf8' });
      assert.equal(r.status, code, r.stdout + r.stderr);
      assert.doesNotMatch(fs.readFileSync(file('out.json'), 'utf8'), /tracePath|"text"/);
    }
    assert.equal(spawnSync(process.execPath, [cli, 'nonsense']).status, 2);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
