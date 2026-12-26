#!/usr/bin/env node
// Metrics and quality gate for `claude plugin eval` results. No model, no network.
//
//   node scripts/eval-stats.mjs collect <aggregate-result.json> --out <file.json> [--plugins a,b]
//   node scripts/eval-stats.mjs report <collected.json> [...]
//   node scripts/eval-stats.mjs compare <old.json> <new.json> --case <name> [--metric costUsd|durationSeconds]
//
// `collect` must run while the traces still exist: start the eval with --keep-temp. It keeps numbers and
// grader verdicts, not transcripts. `report` prints the gate and the totals and exits 1 when it is not green.
// `compare` answers whether a change is an effect or noise.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export const MARKETPLACE_PLUGINS = ['engineering-paved-path', 'research-tools', 'architecture-review', 'sdd-engineering'];

const lines = (text) => text.split('\n').flatMap((l) => {
  try { return l.trim() ? [JSON.parse(l)] : []; } catch { return []; }
});

/** Tokens, calls and loaded plugins of one run, subagents included. */
export function readTrace(text) {
  const events = lines(text);
  const init = events.find((e) => e.type === 'system' && e.subtype === 'init') ?? {};
  const messages = new Set();
  const tools = new Set();
  for (const e of events) {
    if (e.type !== 'assistant' || !e.message) continue;
    messages.add(e.message.id);
    for (const c of Array.isArray(e.message.content) ? e.message.content : []) if (c.type === 'tool_use') tools.add(c.id);
  }
  const usage = events.findLast((e) => e.modelUsage)?.modelUsage ?? {};
  const models = Object.fromEntries(Object.entries(usage).map(([model, u]) => [model, {
    input: u.inputTokens ?? 0, output: u.outputTokens ?? 0,
    cacheRead: u.cacheReadInputTokens ?? 0, cacheWrite: u.cacheCreationInputTokens ?? 0,
  }]));
  const sum = (k) => Object.values(models).reduce((a, m) => a + m[k], 0);
  return {
    plugins: (init.plugins ?? []).map((p) => p.name),
    pluginErrors: init.plugin_errors ?? [],
    tokens: { input: sum('input'), output: sum('output'), cacheRead: sum('cacheRead'), cacheWrite: sum('cacheWrite') },
    models,
    apiCalls: messages.size,
    toolCalls: tools.size,
  };
}

/** Why a run says nothing about the plugin, or null. */
export function invalidReason(run, trace, expected) {
  if (!trace) return 'no trace: run the eval with --keep-temp and collect before cleaning up';
  if (trace.pluginErrors.length) return `plugin errors: ${trace.pluginErrors.map((e) => `${e.plugin} ${e.type}`).join(', ')}`;
  const missing = expected.filter((p) => !trace.plugins.includes(p));
  if (missing.length) return `plugins not loaded: ${missing.join(', ')}`;
  if (run.skippedPaidGraders) return 'judge skipped by the cost ceiling';
  // Turn limits and timeouts are the plugin's result; a refused start or an API error is not.
  if (run.error && !(run.graders ?? []).length) return `not graded: ${run.error}`;
  if (run.error && /API error|rate limit|usage limit|sandbox required|cannot confine/i.test(run.error)) return run.error.slice(0, 160);
  return null;
}

export function collect(result, readFile, expected = MARKETPLACE_PLUGINS) {
  return {
    startedAt: result.startedAt, claudeVersion: result.claudeVersion, partial: result.partial ?? false,
    pluginVersions: Object.fromEntries((result.suite?.plugins ?? []).map((p) => [p.name, p.version])),
    cases: result.cases.map((c) => ({
      name: c.name,
      runs: (c.arms?.with ?? []).map((run) => {
        const text = readFile(run.tracePath);
        const trace = text == null ? null : readTrace(text);
        const { plugins, pluginErrors, ...numbers } = trace ?? {};
        return {
          invalid: invalidReason(run, trace, expected),
          error: run.error ?? null,
          // The harness reports the cost of a run with its judge calls; the workflow is measured without them.
          costUsd: (run.costUsd ?? 0) - (run.judgeCostUsd ?? 0), judgeCostUsd: run.judgeCostUsd ?? 0, durationSeconds: run.durationSeconds, turns: run.turns,
          ...numbers,
          graders: (run.graders ?? []).map(({ name, passed, explanation }) => ({ name, passed, explanation: String(explanation ?? '').slice(0, 300) })),
        };
      }),
    })),
  };
}

/** Several collected files as one list of cases; runs of the same case are joined in order. */
export function merge(files) {
  const cases = new Map();
  for (const f of files) for (const c of f.cases) cases.set(c.name, [...(cases.get(c.name) ?? []), ...c.runs]);
  return [...cases].map(([name, runs]) => ({ name, runs }));
}

/** Critical graders pass in every run; every other grader in all of 1-2 runs, or in two thirds of 3 or more. */
export function gate({ name, runs }) {
  const valid = runs.filter((r) => !r.invalid);
  if (!valid.length) return { name, status: 'INVALID', failures: runs.map((r) => r.invalid) };
  const failures = [];
  for (const grader of new Set(valid.flatMap((r) => r.graders.map((g) => g.name)))) {
    const passed = valid.filter((r) => r.graders.find((g) => g.name === grader)?.passed).length;
    const critical = grader.startsWith('crit-');
    const needed = critical || valid.length < 3 ? valid.length : Math.ceil(valid.length * 2 / 3);
    if (passed < needed) failures.push(`${grader}: ${passed} of ${valid.length}${critical ? ' (critical)' : ''}`);
  }
  // One failed run of an expensive case, on a non-critical grader only: the spec asks for two more runs.
  const retry = failures.length > 0 && valid.length < 3 && !failures.some((f) => f.endsWith('(critical)'));
  return { name, status: failures.length ? (retry ? 'REPEAT' : 'FAIL') : 'PASS', runs: valid.length, failures };
}

export const median = (values) => {
  const v = [...values].sort((a, b) => a - b);
  const mid = v.length >> 1;
  return v.length ? (v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2) : null;
};

/** Cost of all runs, failed and invalid ones too, per run in which every grader passed. Judge cost is separate. */
export function costPerSuccess(runs) {
  const successes = runs.filter((r) => !r.invalid && !r.error && r.graders.length && r.graders.every((g) => g.passed)).length;
  const spent = runs.reduce((a, r) => a + (r.costUsd ?? 0), 0);
  return { runs: runs.length, successes, spent, costPerSuccess: successes ? spent / successes : null };
}

/** Exact one-sided permutation test: how likely a drop of the mean this large is if both groups are the same. */
export function permutationTest(before, after) {
  const all = [...before, ...after];
  const total = all.reduce((a, b) => a + b, 0);
  const observed = after.reduce((a, b) => a + b, 0);
  let hits = 0;
  let count = 0;
  (function choose(start, left, sum) {
    if (!left) { count += 1; if (sum <= observed + 1e-12 * Math.abs(total)) hits += 1; return; }
    for (let i = start; i <= all.length - left; i += 1) choose(i + 1, left - 1, sum + all[i]);
  })(0, after.length, 0);
  return hits / count;
}

export function compare(before, after, metric) {
  const a = before.filter((r) => !r.invalid).map((r) => r[metric]);
  const b = after.filter((r) => !r.invalid).map((r) => r[metric]);
  if (a.length < 5 || b.length < 5) return { verdict: 'NOT-ENOUGH-RUNS', before: a.length, after: b.length };
  const change = median(b) / median(a) - 1;
  const p = permutationTest(a, b);
  return { verdict: change <= -0.1 && p < 0.05 ? 'EFFECT' : 'WITHIN-NOISE', medianBefore: median(a), medianAfter: median(b), change, p };
}

function report(files) {
  const cases = merge(files);
  const results = cases.map(gate);
  for (const [i, c] of cases.entries()) {
    const valid = c.runs.filter((r) => !r.invalid);
    const range = (f) => (valid.length ? `${f(median(valid.map((r) => r.costUsd)))}` : '-');
    console.log(`${results[i].status.padEnd(7)} ${c.name}  ${valid.length}/${c.runs.length} valid, median ${range((n) => `$${n.toFixed(3)}`)}, ${valid.length ? median(valid.map((r) => r.durationSeconds)) : '-'} s`);
    for (const f of results[i].failures) console.log(`          ${f}`);
  }
  const runs = cases.flatMap((c) => c.runs);
  const spent = (k) => runs.reduce((a, r) => a + (r[k] ?? 0), 0);
  console.log(`\nspent $${(spent('costUsd') + spent('judgeCostUsd')).toFixed(2)}, of it judge $${spent('judgeCostUsd').toFixed(2)}, ${runs.length} runs`);
  const partial = files.some((f) => f.partial);
  if (partial) console.log('partial result: a run was not started');
  const green = !partial && results.every((r) => r.status === 'PASS');
  console.log(`gate: ${green ? 'GREEN' : 'NOT GREEN'}`);
  return green;
}

function main([command, ...args]) {
  const option = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
  const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
  if (command === 'collect') {
    const out = option('--out');
    const plugins = option('--plugins')?.split(',');
    if (args.length !== 1 || !out) throw new Error('usage: collect <aggregate-result.json> --out <file.json> [--plugins a,b]');
    const data = collect(json(args[0]), (p) => (p && fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null), plugins);
    fs.writeFileSync(out, `${JSON.stringify(data, null, 1)}\n`);
    return report([data]);
  }
  if (command === 'report' && args.length) return report(args.map(json));
  if (command === 'compare') {
    const name = option('--case');
    const metric = option('--metric') ?? 'costUsd';
    const [before, after] = args.map((f) => json(f).cases.find((c) => c.name === name)?.runs);
    if (!before || !after) throw new Error('usage: compare <old.json> <new.json> --case <name> [--metric costUsd|durationSeconds]');
    console.log(JSON.stringify({ case: name, metric, ...compare(before, after, metric), workflowBefore: costPerSuccess(before), workflowAfter: costPerSuccess(after) }, null, 1));
    return true;
  }
  throw new Error('usage: eval-stats.mjs collect | report | compare');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { process.exitCode = main(process.argv.slice(2)) ? 0 : 1; } catch (e) { console.error(e.message); process.exitCode = 2; }
}
