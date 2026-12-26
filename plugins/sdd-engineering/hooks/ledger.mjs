#!/usr/bin/env node
// PostToolUse hook (Agent | Write | Edit). Appends one line per workflow step to
// <feature folder>/ledger.jsonl, which /sdd-engineering:workflow-retro reads.
//
// A feature folder is one whose spec.md or plan.md starts with a workflow marker. Without such a file in
// the call the hook writes nothing. The line holds ids, git state and the plugin version: no prompt, no
// code, no absolute path. It never blocks: every failure ends in exit code 0.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PLANNER = 'sdd-engineering:implementation-planner';
const STAGES = {
  [PLANNER]: 'plan',
  'sdd-engineering:implementer': 'implement',
  'sdd-engineering:test-writer': 'test',
  'sdd-engineering:plan-verifier': 'review',
  'architecture-review:architecture-reviewer': 'review',
};
const MARKERS = { '<!-- spec-creator -->': 'spec', '<!-- planner-plan -->': 'plan' };

const attempt = (fn) => { try { return fn(); } catch { return null; } };
const git = (cwd, ...args) => attempt(() =>
  execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }).trim() || null);

// The feature folder of a marked spec.md or plan.md inside the project, else null.
function findFeature(candidate, cwd, root) {
  for (const base of [cwd, root]) {
    const file = attempt(() => fs.realpathSync.native(path.resolve(base, candidate)));
    if (!file || !/^(spec|plan)\.md$/.test(path.basename(file))) continue;
    const inside = path.relative(root, file);
    if (inside.startsWith('..') || path.isAbsolute(inside)) continue;
    const kind = MARKERS[attempt(() => fs.readFileSync(file, 'utf8').split('\n', 1)[0].trim())];
    if (kind) return { dir: path.dirname(file), kind };
  }
  return null;
}

function pathsIn(prompt) {
  const quoted = [...prompt.matchAll(/["'`]([^"'`\n]*?(?:spec|plan)\.md)["'`]/g)].map((m) => m[1]);
  const plain = prompt.match(/[^\s"'`<>()[\],;]*(?:spec|plan)\.md/g) ?? [];
  return [...quoted, ...plain];
}

function main() {
  const event = JSON.parse(fs.readFileSync(0, 'utf8'));
  const input = event.tool_input ?? {};
  const candidates = event.tool_name === 'Agent' ? pathsIn(input.prompt ?? '')
    : ['Write', 'Edit'].includes(event.tool_name) && /(spec|plan)\.md$/.test(input.file_path ?? '') ? [input.file_path]
      : [];
  if (!candidates.length) return; // the usual case: leave before starting git

  const cwd = fs.realpathSync.native(event.cwd ?? process.cwd());
  const top = git(cwd, 'rev-parse', '--show-toplevel');
  const root = top ? fs.realpathSync.native(top) : cwd;

  let feature;
  for (const candidate of candidates) if ((feature = findFeature(candidate, cwd, root))) break;
  if (!feature) return;

  const launched = event.tool_name === 'Agent';
  const actor = launched ? input.subagent_type || 'general-purpose' : event.agent_type || 'main';
  const stage = launched ? STAGES[actor] ?? 'support' : feature.kind;
  // run-plan ticks finished tasks in plan.md; only the planner's own writes are planning.
  if (!launched && stage === 'plan' && actor !== PLANNER && actor !== 'implementation-planner') return;

  const manifest = attempt(() => JSON.parse(fs.readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.claude-plugin', 'plugin.json'), 'utf8')));
  fs.appendFileSync(path.join(feature.dir, 'ledger.jsonl'), `${JSON.stringify({
    ts: new Date().toISOString(),
    session_id: event.session_id ?? null,
    branch: git(root, 'branch', '--show-current'),
    head: git(root, 'rev-parse', '--short', 'HEAD'),
    stage,
    actor,
    agent_id: event.tool_response?.agentId ?? null,
    tool_use_id: event.tool_use_id ?? null,
    in_agent_id: event.agent_id ?? null,
    plugin: manifest?.name ?? null,
    plugin_version: manifest?.version ?? null,
  })}\n`);
}

try { main(); } catch (e) { console.error(`sdd-engineering ledger: ${e.message}`); }
