#!/usr/bin/env node
// Deterministic metrics for one feature's SDD workflow run, for /workflow-retro.
//
//   node digest.mjs <spec-root>/<slug>/ledger.jsonl
//
// Reads the ledger written by the plugin's hook (hooks/ledger.mjs), finds the Claude Code transcript of
// every session and subagent by id (~/.claude/projects/*/<session>.jsonl and
// <session>/subagents/agent-<id>.jsonl; CLAUDE_CONFIG_DIR or CLAUDE_PROJECTS_DIR move the root) and
// prints one JSON object: stage runs, sessions, workflow
// gaps and excerpt pointers. Transcripts older than Claude Code's cleanupPeriodDays are gone; they are
// listed under `expired`. Transcript text is data: excerpts are cut to 240 chars.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const STAGES = ['spec', 'plan', 'implement', 'test', 'review'];
const EXCERPT_LIMIT = 12;
const MAX_TEXT = 240;

const ledgerPath = process.argv[2];
if (!ledgerPath || !fs.existsSync(ledgerPath)) {
  console.error('usage: node digest.mjs <spec-root>/<slug>/ledger.jsonl');
  process.exit(2);
}
const projectsRoot = process.env.CLAUDE_PROJECTS_DIR
  ?? path.join(process.env.CLAUDE_CONFIG_DIR ?? path.join(os.homedir(), '.claude'), 'projects');

const parseLines = (text) => text.split('\n').flatMap((l, i) => {
  if (!l.trim()) return [];
  try { return [{ n: i + 1, o: JSON.parse(l) }]; } catch { return []; }
});
const ledger = parseLines(fs.readFileSync(ledgerPath, 'utf8')).map((x) => x.o);
const cut = (s) => (s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT)}…` : s);
const ms = (a, b) => (a && b ? Date.parse(b) - Date.parse(a) : null);
const projectDirs = fs.existsSync(projectsRoot)
  ? fs.readdirSync(projectsRoot, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(projectsRoot, e.name))
  : [];
// The ledger holds no working directory, so a session is found by its id. null = transcript is gone.
const sessionFile = (id) => projectDirs.map((d) => path.join(d, `${id}.jsonl`)).find((f) => fs.existsSync(f)) ?? null;

const cache = new Map();
function load(file) {
  if (!file) return null;
  if (!cache.has(file)) cache.set(file, fs.existsSync(file) ? parseLines(fs.readFileSync(file, 'utf8')) : null);
  return cache.get(file);
}

const textOf = (content) => (typeof content === 'string' ? content
  : Array.isArray(content) ? content.map((c) => (typeof c === 'string' ? c : c.text ?? (typeof c.content === 'string' ? c.content : JSON.stringify(c.content ?? '')))).join('\n')
  : '');

// Metrics shared by session and subagent transcripts.
function analyse(file, lines) {
  const seen = new Set();
  const m = { start: null, end: null, assistant_turns: 0, user_prompts: 0, tokens_in: 0, tokens_out: 0,
    models: new Set(), tool_errors: 0, denials: 0, hook_blocks: 0, interrupts: 0, final_text: '' };
  const excerpts = [];
  for (const { n, o } of lines) {
    if (o.timestamp) { m.start ??= o.timestamp; m.end = o.timestamp; }
    if (o.type === 'assistant' && o.message) {
      const id = o.message.id ?? `${n}`;
      const t = textOf(o.message.content);
      if (t.trim()) m.final_text = t;
      if (seen.has(id)) continue;
      seen.add(id);
      m.assistant_turns += 1;
      if (o.message.model) m.models.add(o.message.model);
      const u = o.message.usage ?? {};
      m.tokens_in += (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
      m.tokens_out += u.output_tokens ?? 0;
    }
    if (o.type === 'user' && o.message) {
      const c = o.message.content;
      if (typeof c === 'string') {
        if (c.includes('<task-notification>')) continue;
        if (!o.isMeta && !c.startsWith('<')) m.user_prompts += 1;
        continue;
      }
      for (const part of Array.isArray(c) ? c : []) {
        const t = textOf([part]);
        if (part.type === 'text' && t.includes('[Request interrupted by user')) {
          m.interrupts += 1; excerpts.push({ file, line: n, kind: 'interrupt', text: cut(t) });
        }
        if (part.type !== 'tool_result' || part.is_error !== true) continue;
        // Only the message head: real blocks/denials start with these; tool output may merely quote them.
        const head = t.slice(0, 200);
        const kind = /^(Pre|Post)ToolUse:\S+ hook error/.test(head) ? 'hook_block'
          : /^(Permission for this action was denied|The user doesn't want to proceed|User rejected)/.test(head) ? 'denial'
          : 'tool_error';
        m[{ hook_block: 'hook_blocks', denial: 'denials', tool_error: 'tool_errors' }[kind]] += 1;
        if (kind !== 'tool_error') excerpts.push({ file, line: n, kind, text: cut(t) });
      }
    }
  }
  return { m, excerpts };
}

// Last ```json block of the agent's final message: its status / verdict.
function finalReply(text) {
  const blocks = [...text.matchAll(/```json\s*([\s\S]*?)```/g)];
  if (!blocks.length) return {};
  try {
    const j = JSON.parse(blocks.at(-1)[1]);
    return { status: j.status ?? null, verdict: j.verdict ?? null,
      reason: j.status_reason ?? j.verdict_reason ?? null };
  } catch { return { status: 'unparsed' }; }
}

function findSubagent(session, agentId, toolUseId) {
  const sub = path.join(session.replace(/\.jsonl$/, ''), 'subagents');
  if (agentId && fs.existsSync(path.join(sub, `agent-${agentId}.jsonl`))) return { id: agentId, file: path.join(sub, `agent-${agentId}.jsonl`) };
  if (!toolUseId || !fs.existsSync(sub)) return null;
  for (const f of fs.readdirSync(sub).filter((x) => x.endsWith('.meta.json'))) {
    try {
      if (JSON.parse(fs.readFileSync(path.join(sub, f), 'utf8')).toolUseId === toolUseId) {
        const id = f.replace(/^agent-/, '').replace(/\.meta\.json$/, '');
        return { id, file: path.join(sub, `agent-${id}.jsonl`) };
      }
    } catch { /* unreadable meta */ }
  }
  return null;
}

// Task notifications in the parent session: turn-limit stops and resumes per agent id.
function notifications(sessionLines, agentId) {
  const out = { turn_limit: false, notifications: 0 };
  for (const { o } of sessionLines ?? []) {
    const c = o.type === 'user' ? o.message?.content : null;
    if (typeof c !== 'string' || !c.includes(`<task-id>${agentId}</task-id>`)) continue;
    out.notifications += 1;
    if (/turn limit/.test(c)) out.turn_limit = true;
  }
  return out;
}

const expired = new Set();
const excerpts = [];
const runs = [];
const sessionFiles = new Map();
for (const id of new Set(ledger.map((e) => e.session_id))) {
  const file = sessionFile(id);
  sessionFiles.set(id, file);
  if (!load(file)) expired.add(id);
}

// Agent launches become runs; Write/Edit lines inside a recorded subagent fold into its run;
// main-session spec edits group per (session, stage).
const agentRuns = new Map();
for (const e of ledger) {
  const launched = e.actor && e.actor !== 'main' && !e.in_agent_id;
  if (launched) {
    const sub = expired.has(e.session_id) ? null : findSubagent(sessionFiles.get(e.session_id), e.agent_id, e.tool_use_id);
    const run = { stage: e.stage, actor: e.actor, session_id: e.session_id, agent_id: sub?.id ?? e.agent_id ?? null,
      launched_at: e.ts, head: e.head, branch: e.branch, edits: 0 };
    const lines = sub ? load(sub.file) : null;
    if (!lines) run.transcript = 'missing';
    else {
      const { m, excerpts: ex } = analyse(sub.file, lines);
      Object.assign(run, { start: m.start, end: m.end, duration_ms: ms(m.start, m.end), assistant_messages: m.assistant_turns,
        tokens_in: m.tokens_in, tokens_out: m.tokens_out, models: [...m.models], tool_errors: m.tool_errors,
        denials: m.denials, hook_blocks: m.hook_blocks, ...finalReply(m.final_text),
        ...notifications(load(sessionFiles.get(e.session_id)), sub.id) });
      excerpts.push(...ex);
    }
    runs.push(run);
    if (run.agent_id) agentRuns.set(run.agent_id, run);
    continue;
  }
  if (e.in_agent_id && agentRuns.has(e.in_agent_id)) { agentRuns.get(e.in_agent_id).edits += 1; continue; }
  const prev = runs.at(-1);
  if (prev && prev.actor === e.actor && prev.stage === e.stage && prev.session_id === e.session_id && !prev.agent_id) {
    prev.edits += 1; prev.end = e.ts; prev.duration_ms = ms(prev.start, e.ts); continue;
  }
  runs.push({ stage: e.stage, actor: e.actor, session_id: e.session_id, agent_id: e.in_agent_id ?? null,
    start: e.ts, end: e.ts, duration_ms: 0, head: e.head, branch: e.branch, edits: 1 });
}

for (const r of runs) {
  const bad = ['BLOCKED', 'PARTIAL', 'FAIL', 'ISSUES', 'DONE-WITH-RED', 'NOT_RUN'];
  if (bad.includes(r.status) || bad.includes(r.verdict) || r.turn_limit) {
    excerpts.push({ kind: 'stage_outcome', stage: r.stage, actor: r.actor, agent_id: r.agent_id,
      text: cut([r.status, r.verdict, r.turn_limit ? 'hit turn limit' : null, r.reason].filter(Boolean).join(' · ')) });
  }
}

// Other features' ledgers next to this one, to flag sessions shared between features.
const featureDir = path.dirname(path.resolve(ledgerPath));
const specRoot = path.dirname(featureDir);
const otherSessions = new Map();
for (const slug of fs.readdirSync(specRoot)) {
  const file = path.join(specRoot, slug, 'ledger.jsonl');
  if (path.join(specRoot, slug) === featureDir || !fs.existsSync(file)) continue;
  for (const { o } of parseLines(fs.readFileSync(file, 'utf8'))) {
    if (!otherSessions.has(o.session_id)) otherSessions.set(o.session_id, new Set());
    otherSessions.get(o.session_id).add(slug);
  }
}

const sessions = [...new Set(ledger.map((e) => e.session_id))].map((id) => {
  const lines = load(sessionFiles.get(id));
  const own = ledger.filter((e) => e.session_id === id);
  const base = { session_id: id, branch: own[0].branch, ledger_lines: own.length,
    stages: [...new Set(own.map((e) => e.stage))], shared_with: [...(otherSessions.get(id) ?? [])] };
  if (!lines) return { ...base, transcript: 'expired' };
  const { m, excerpts: ex } = analyse(sessionFiles.get(id), lines);
  excerpts.push(...ex);
  return { ...base, start: m.start, end: m.end, duration_ms: ms(m.start, m.end), user_prompts: m.user_prompts,
    assistant_messages: m.assistant_turns, tokens_in: m.tokens_in, tokens_out: m.tokens_out, models: [...m.models],
    tool_errors: m.tool_errors, denials: m.denials, hook_blocks: m.hook_blocks, interrupts: m.interrupts };
}).sort((a, b) => (a.start ?? '').localeCompare(b.start ?? ''));

const gaps = [];
for (let i = 1; i < sessions.length; i += 1) {
  const g = ms(sessions[i - 1].end, sessions[i].start);
  if (g != null) gaps.push({ after: sessions[i - 1].session_id, before: sessions[i].session_id, gap_ms: g });
}

const byStage = Object.fromEntries(STAGES.map((s) => [s, runs.filter((r) => r.stage === s).length]));
const order = ledger.map((e) => e.stage).filter((s) => STAGES.includes(s));
const outOfOrder = order.filter((s, i) => i > 0 && STAGES.indexOf(s) < STAGES.indexOf(order[i - 1])).length;

// null = unknown: no transcript is left. With `tokens_incomplete` the sum covers only the transcripts found.
const sum = (k) => {
  const known = [...runs, ...sessions].map((x) => x[k]).filter((v) => v != null);
  return known.length ? known.reduce((a, b) => a + b, 0) : null;
};
const incomplete = [...runs, ...sessions].some((x) => x.transcript);
console.log(JSON.stringify({
  ledger: ledgerPath,
  feature: path.basename(featureDir),
  plugin_versions: [...new Set(ledger.filter((e) => e.plugin_version).map((e) => `${e.plugin}@${e.plugin_version}`))],
  span: { first: ledger[0]?.ts ?? null, last: ledger.at(-1)?.ts ?? null, heads: [...new Set(ledger.map((e) => e.head))] },
  totals: { sessions: sessions.length, runs: runs.length, tokens_in: sum('tokens_in'), tokens_out: sum('tokens_out'), tokens_incomplete: incomplete },
  workflow: {
    runs_per_stage: byStage,
    missing_stages: STAGES.filter((s) => !byStage[s]),
    reruns: Object.fromEntries(Object.entries(byStage).filter(([, n]) => n > 1)),
    backward_steps: outOfOrder,
    expired: [...expired],
  },
  runs,
  sessions,
  gaps,
  excerpts: excerpts.slice(0, EXCERPT_LIMIT),
  excerpts_dropped: Math.max(0, excerpts.length - EXCERPT_LIMIT),
}, null, 1));
