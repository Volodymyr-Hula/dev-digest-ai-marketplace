#!/usr/bin/env node
// Static checks for the marketplace and its plugins. No model, no network, no dependencies.
//
//   node scripts/check-plugins.mjs [plugin ...] [--root <dir>]
//
// Checks: manifest and marketplace agree; nothing project-specific, secret or machine-specific is
// shipped; every `plugin:component` reference and relative path resolves; eval cases load the plugins they
// test and have a critical grader.
// Prints `file:line: message` per problem and exits 1 when there is one.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const rootFlag = args.indexOf('--root');
const root = rootFlag >= 0
  ? path.resolve(args.splice(rootFlag, 2)[1] ?? '.')
  : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const problems = [];
const report = (file, line, message) =>
  problems.push(`${path.relative(root, file).replaceAll('\\', '/')}:${line}: ${message}`);
const readJson = (file) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { report(file, 1, `cannot read JSON: ${e.message}`); return null; }
};

const marketplaceFile = path.join(root, '.claude-plugin', 'marketplace.json');
const marketplace = readJson(marketplaceFile);
const plugins = new Map();
for (const entry of marketplace?.plugins ?? []) {
  const dir = path.resolve(root, entry.source);
  const manifestFile = path.join(dir, '.claude-plugin', 'plugin.json');
  const manifest = readJson(manifestFile);
  if (!manifest) continue;
  if (manifest.name !== entry.name) report(manifestFile, 1, `name "${manifest.name}" differs from marketplace entry "${entry.name}"`);
  if ('version' in entry) report(marketplaceFile, 1, `entry "${entry.name}" repeats version; keep it in plugin.json only`);
  if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(manifest.version ?? '')) report(manifestFile, 1, 'version is missing or not SemVer');
  plugins.set(entry.name, { dir, manifestFile, dependencies: (manifest.dependencies ?? []).map((d) => d.name ?? d) });
}
for (const { manifestFile, dependencies } of plugins.values()) {
  for (const d of dependencies) if (!plugins.has(d)) report(manifestFile, 1, `dependency "${d}" is not in this marketplace`);
}
for (const name of args) if (!plugins.has(name)) report(marketplaceFile, 1, `unknown plugin "${name}"`);

// Files that name the origin of a component on purpose.
const PROVENANCE = new Set(['LICENSE', 'NOTICE.md', 'CHANGELOG.md']);
const PROJECT_SPECIFIC = /devdigest|reviewer-core|vendor\/shared|server\/clones|92268dc9|client-layout/i;
const FORBIDDEN = [
  [/sk-ant-[\w-]{10,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|AKIA[0-9A-Z]{16}|xox[abprs]-[\w-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'looks like a secret'],
  [/(?<![\w/])[A-Za-z]:[\\/](?!\/)\w|(?<![\w.:/])\/(?:Users|home)\/[a-z][\w.-]*\//, 'absolute path'],
  [/context7/i, 'refers to a connector that users of the plugin may not have'],
];

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) return e.name === 'node_modules' || (e.name === 'results' && path.basename(dir) === 'evals') ? [] : walk(p);
  return [p];
});
const componentExists = (plugin, name) => {
  const { dir } = plugins.get(plugin);
  return fs.existsSync(path.join(dir, 'skills', name, 'SKILL.md')) || fs.existsSync(path.join(dir, 'agents', `${name}.md`));
};
const reference = new RegExp(`(?<![\\w-])(${[...plugins.keys()].join('|')}):([a-z][a-z0-9-]*)`, 'g');

function checkPath(file, line, target, base, pluginDir) {
  const resolved = path.resolve(base, decodeURIComponent(target));
  const rel = path.relative(pluginDir, resolved);
  if (rel.startsWith('..') || path.isAbsolute(rel)) report(file, line, `path leaves the plugin: ${target}`);
  else if (!fs.existsSync(resolved)) report(file, line, `path does not exist: ${target}`);
}

// `owner` is a plugin, or the shared evals/ folder, which may use every plugin.
function checkFile(file, name, { dir, dependencies }) {
  const text = fs.readFileSync(file, 'utf8');
  // Graders hold patterns, and files of a case are parts of a project that the scaffold puts together.
  const markdown = file.endsWith('.md') && !/[\\/]evals[\\/].*[\\/](graders|files)[\\/]/.test(file);
  const skillDir = /^(.*[\\/]skills[\\/][^\\/]+)/.exec(file)?.[1];
  let fence = null;
  text.split(/\r?\n/).forEach((content, i) => {
    const line = i + 1;
    if (!PROVENANCE.has(path.basename(file))) {
      const hit = PROJECT_SPECIFIC.exec(content);
      if (hit) report(file, line, `project-specific text: ${hit[0]}`);
    }
    for (const [pattern, why] of FORBIDDEN) if (pattern.test(content)) report(file, line, why);
    for (const [, plugin, component] of content.matchAll(reference)) {
      if (!componentExists(plugin, component)) report(file, line, `unknown component ${plugin}:${component}`);
      if (plugin !== name && !dependencies.includes(plugin)) report(file, line, `${plugin} is not a dependency of ${name}`);
    }
    for (const [, variable, target] of content.matchAll(/\$\{(CLAUDE_SKILL_DIR|CLAUDE_PLUGIN_ROOT)\}\/([\w./-]+)/g)) {
      const base = variable === 'CLAUDE_PLUGIN_ROOT' ? dir : skillDir;
      if (base) checkPath(file, line, target, base, dir);
      else report(file, line, 'CLAUDE_SKILL_DIR is only set inside a skill');
    }
    if (!markdown) return;
    const mark = /^\s*(`{3,}|~{3,})/.exec(content)?.[1];
    if (mark && (!fence || (mark[0] === fence[0] && mark.length >= fence.length))) { fence = fence ? null : mark; return; }
    if (fence) return;
    for (const [, target] of content.replace(/`[^`]*`(?!\])/g, '').matchAll(/\]\(([^)\s]+)[^)]*\)/g)) {
      if (!/^(#|[a-z][a-z0-9+.-]*:)/i.test(target)) checkPath(file, line, target.split('#')[0], path.dirname(file), dir);
    }
  });
}

const GRADERS = new Set(['regex', 'tool_used', 'tool_order', 'file_exists', 'llm', 'baseline']);
function checkEvals(evals, { dir: containment, dependencies }, shared) {
  if (!fs.existsSync(evals)) return;
  for (const entry of fs.readdirSync(evals, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('_') || ['mocks', 'results'].includes(entry.name)) continue;
    const dir = path.join(evals, entry.name);
    const prompt = path.join(dir, 'prompt.md');
    if (!fs.existsSync(prompt)) { report(dir, 1, 'eval case has no prompt.md'); continue; }
    const frontmatter = fs.readFileSync(prompt, 'utf8').split(/^---\r?$/m)[1] ?? '';
    // `claude plugin eval` drops a case with broken YAML and runs the others.
    for (const line of frontmatter.split('\n')) if (/^\w+:\s+[^"'[\s].*(: | #)/.test(line)) report(prompt, 1, `quote this value, it is not valid YAML: ${line.trim()}`);
    if (shared) {
      const listed = /^plugins:\s*(\[.*\])\s*$/m.exec(fs.readFileSync(prompt, 'utf8'))?.[1] ?? '[]';
      const loaded = new Set(JSON.parse(listed).map((p) => path.resolve(dir, p)));
      for (const [name, p] of plugins) if (!loaded.has(p.dir)) report(prompt, 1, `case does not load ${name}`);
    }
    const graderDir = path.join(dir, 'graders');
    const graders = fs.existsSync(graderDir) ? fs.readdirSync(graderDir).filter((f) => f.endsWith('.md')) : [];
    if (!graders.length) report(prompt, 1, 'eval case has no grader');
    else if (!graders.some((g) => g.startsWith('crit-'))) report(prompt, 1, 'eval case has no critical grader (crit-*.md)');
    for (const g of graders) {
      const file = path.join(graderDir, g);
      const type = /^---\r?\n[\s\S]*?^type:\s*(\w+)/m.exec(fs.readFileSync(file, 'utf8'))?.[1];
      if (!GRADERS.has(type)) report(file, 1, `unknown grader type: ${type ?? 'none'}`);
    }
    const caseFile = path.join(dir, 'case.yaml');
    const script = fs.existsSync(caseFile) ? /scaffold_script:\s*(\S+)/.exec(fs.readFileSync(caseFile, 'utf8'))?.[1] : null;
    if (script) checkPath(caseFile, 1, script, dir, containment);
  }
  // Claude Code does not load a plugin whose dependencies are missing, and an eval of one plugin loads only that one.
  if (!shared && dependencies.length) report(evals, 1, 'a plugin with dependencies is not loaded by its own evals; move the cases to evals/ in the root');
}

const selected = args.length ? args.filter((n) => plugins.has(n)) : [...plugins.keys()];
for (const name of selected) {
  const owner = plugins.get(name);
  for (const file of walk(owner.dir)) checkFile(file, name, owner);
  checkEvals(path.join(owner.dir, 'evals'), owner, false);
}
const sharedEvals = path.join(root, 'evals');
if (!args.length && fs.existsSync(sharedEvals)) {
  const owner = { dir: root, dependencies: [...plugins.keys()] };
  for (const file of walk(sharedEvals)) checkFile(file, null, owner);
  checkEvals(sharedEvals, owner, true);
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`ok: ${[...selected, ...(args.length ? [] : ['evals'])].join(', ')}`);
