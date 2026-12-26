#!/usr/bin/env node
// Builds the data of the catalog site from the repository. No model, no network.
//
//   node scripts/build-index.mjs [--root <dir>] [--out <dir>]
//
// Writes index.json, releases.json, stats.json and bodies/ to site/public. Any problem is printed as
// `file:line: message`; then nothing is written and the exit code is 1. Fields: docs/SITE-SPEC.md.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import semver from 'semver';
import { LineCounter, parseDocument } from 'yaml';

const SCHEMA_VERSION = 1;
const NAME = /^[a-z0-9][a-z0-9-]*$/;
// Component kinds the site has no page for. Skipping them silently would make the catalog incomplete.
const UNSUPPORTED_PATHS = ['commands', '.mcp.json', '.lsp.json', 'output-styles', 'workflows', 'themes', 'monitors', 'bin', 'SKILL.md'];
const UNSUPPORTED_FIELDS = ['skills', 'commands', 'agents', 'hooks', 'mcpServers', 'lspServers', 'outputStyles', 'workflows', 'experimental'];

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isTextList = (v) => Array.isArray(v) && v.every(isText);

/** Reads the repository at `root`. Returns `{ problems, warnings, files }`; `files` maps output path to text. */
export function buildCatalog(root) {
  const problems = [];
  const warnings = [];
  const report = (file, line, message) => { problems.push(`${file}:${line}: ${message}`); };

  // All paths below are relative to the repository and use forward slashes.
  const absolute = (file) => path.join(root, file);
  const exists = (file) => fs.existsSync(absolute(file));
  const list = (dir) => (exists(dir) ? fs.readdirSync(absolute(dir), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)) : []);
  const readText = (file) => {
    try {
      const text = fs.readFileSync(absolute(file), 'utf8').replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
      if (text.trim()) return text;
      report(file, 1, 'file is empty');
    } catch (e) {
      report(file, 1, e.code === 'ENOENT' ? 'file is missing' : `cannot read file: ${e.message}`);
    }
    return null;
  };
  const readJson = (file) => {
    const text = readText(file);
    if (text === null) return null;
    try {
      const value = JSON.parse(text);
      if (isObject(value)) return value;
      report(file, 1, 'must be a JSON object');
    } catch (e) {
      report(file, 1, `cannot read JSON: ${e.message}`);
    }
    return null;
  };
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }).trim();
  const tryGit = (...args) => { try { return git(...args); } catch { return null; } };

  const commit = tryGit('rev-parse', 'HEAD');
  if (!commit) report('.git', 1, 'the catalog needs a Git repository with a commit');
  else if (git('rev-parse', '--is-shallow-repository') === 'true') report('.git', 1, 'shallow clone: tags and releases are not visible, fetch the full history');

  const marketplaceFile = '.claude-plugin/marketplace.json';
  const marketplace = readJson(marketplaceFile);
  if (!marketplace) return { problems, warnings, files: null };
  for (const field of ['name', 'description']) if (!isText(marketplace[field])) report(marketplaceFile, 1, `${field} is missing or not a string`);
  if (isText(marketplace.name) && !/^[\w][\w.-]*$/.test(marketplace.name)) report(marketplaceFile, 1, `name "${marketplace.name}" cannot be used in an install command`);
  if (!isText(marketplace.owner?.name)) report(marketplaceFile, 1, 'owner.name is missing');
  if (!Array.isArray(marketplace.plugins) || !marketplace.plugins.length) report(marketplaceFile, 1, 'plugins is missing or empty');

  const codeowners = readText('CODEOWNERS') ?? '';
  const files = new Map();
  const plugins = [];
  const artifacts = [];

  for (const entry of Array.isArray(marketplace.plugins) ? marketplace.plugins : []) {
    if (!isObject(entry) || !NAME.test(entry.name ?? '')) { report(marketplaceFile, 1, `plugin entry without a valid name: ${JSON.stringify(entry?.name)}`); continue; }
    if (plugins.some((p) => p.name === entry.name)) { report(marketplaceFile, 1, `plugin "${entry.name}" is listed twice`); continue; }
    const sourcePath = typeof entry.source === 'string' ? path.posix.normalize(entry.source).replace(/\/$/, '') : '';
    if (!sourcePath || sourcePath === '.' || sourcePath.startsWith('..') || path.posix.isAbsolute(sourcePath)) {
      report(marketplaceFile, 1, `source of "${entry.name}" must be a folder of this repository`);
      continue;
    }
    const plugin = readPlugin(entry.name, sourcePath);
    if (plugin) plugins.push(plugin);
  }

  function readPlugin(name, dir) {
    const manifestFile = `${dir}/.claude-plugin/plugin.json`;
    const manifest = readJson(manifestFile);
    if (!manifest) return null;
    if (manifest.name !== name) report(manifestFile, 1, `name "${manifest.name}" differs from marketplace entry "${name}"`);
    if (!semver.valid(manifest.version)) report(manifestFile, 1, 'version is missing or not SemVer');
    for (const field of ['description', 'license']) if (!isText(manifest[field])) report(manifestFile, 1, `${field} is missing or not a string`);
    if (!isText(manifest.author?.name)) report(manifestFile, 1, 'author.name is missing');
    if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(manifest.repository ?? '')) report(manifestFile, 1, 'repository must be the https URL of a GitHub repository');
    if (manifest.keywords !== undefined && !isTextList(manifest.keywords)) report(manifestFile, 1, 'keywords must be a list of strings');
    for (const field of UNSUPPORTED_FIELDS) if (field in manifest) report(manifestFile, 1, `the catalog cannot show components set by "${field}"`);
    for (const p of UNSUPPORTED_PATHS) if (exists(`${dir}/${p}`)) report(`${dir}/${p}`, 1, 'the catalog cannot show this kind of component');

    const dependencies = [];
    if (manifest.dependencies !== undefined && !Array.isArray(manifest.dependencies)) report(manifestFile, 1, 'dependencies must be a list');
    for (const d of Array.isArray(manifest.dependencies) ? manifest.dependencies : []) {
      const dependency = typeof d === 'string' ? { name: d } : d;
      if (!isText(dependency?.name)) report(manifestFile, 1, 'dependency without a name');
      else dependencies.push({ name: dependency.name, range: dependency.version ?? '*' });
    }

    const rule = codeowners.split('\n').map((l) => l.replace(/#.*/, '').trim().split(/\s+/)).findLast(([pattern]) => pattern === `/${dir}/`);
    const owners = rule?.slice(1) ?? [];
    if (!owners.length) report('CODEOWNERS', 1, `no owner for /${dir}/`);

    const readme = readText(`${dir}/README.md`);
    const compatibilityText = readText(`${dir}/COMPATIBILITY.md`);
    const compatibility = /^\|\s*Claude Code\s*\|([^|]+)\|/m.exec(compatibilityText ?? '')?.[1].replaceAll('`', '').trim();
    if (compatibilityText && !compatibility) report(`${dir}/COMPATIBILITY.md`, 1, 'no "Claude Code" row in the table');
    if (readme) files.set(`bodies/${name}.readme.md`, readme);
    if (compatibilityText) files.set(`bodies/${name}.compatibility.md`, compatibilityText);

    const own = [...readSkills(name, dir), ...readAgents(name, dir), ...readHooks(name, dir)];
    if (!own.length) report(manifestFile, 1, 'plugin has no components');
    artifacts.push(...own);

    return {
      name,
      version: manifest.version,
      description: manifest.description,
      owners,
      author: manifest.author?.name,
      license: manifest.license,
      repository: manifest.repository,
      keywords: isTextList(manifest.keywords) ? manifest.keywords : [],
      compatibility,
      dependencies,
      usedBy: [],
      artifacts: own.map((a) => a.id),
      sourcePath: dir,
      readme: `bodies/${name}.readme.md`,
      compatibilityBody: `bodies/${name}.compatibility.md`,
      manifestFile,
      changelog: readText(`${dir}/CHANGELOG.md`),
    };
  }

  function readFrontmatter(file, expectedName) {
    const text = readText(file);
    if (text === null) return null;
    const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text);
    if (!match) { report(file, 1, 'no frontmatter'); return null; }
    const lineCounter = new LineCounter();
    const document = parseDocument(match[1], { lineCounter });
    if (document.errors.length) {
      for (const e of document.errors) report(file, lineCounter.linePos(e.pos[0]).line + 1, `cannot read frontmatter: ${e.message.split('\n')[0]}`);
      return null;
    }
    const data = document.toJS();
    if (!isObject(data)) { report(file, 1, 'frontmatter must be a list of fields'); return null; }
    const lineOf = (field) => 1 + Math.max(1, match[1].split('\n').findIndex((l) => l.startsWith(`${field}:`)) + 1);
    const before = problems.length;
    const check = (field, ok, expected) => { if (field in data && !ok(data[field])) report(file, lineOf(field), `${field} must be ${expected}`); };
    for (const field of ['name', 'description']) if (!isText(data[field])) report(file, lineOf(field), `${field} is missing or not a string`);
    if (isText(data.name) && data.name !== expectedName) report(file, lineOf('name'), `name "${data.name}" differs from "${expectedName}" on disk`);
    for (const f of ['tools', 'disallowedTools', 'allowed-tools', 'argument-hint']) check(f, (v) => isText(v) || isTextList(v), 'a string or a list of strings');
    for (const f of ['model', 'effort']) check(f, isText, 'a string');
    for (const f of ['disable-model-invocation', 'user-invocable']) check(f, (v) => typeof v === 'boolean', 'true or false');
    check('maxTurns', (v) => Number.isInteger(v) && v > 0, 'a positive number');
    const body = text.slice(match[0].length).trim();
    if (!body) report(file, 1, 'no text after the frontmatter');
    return problems.length === before ? { data, body: `${body}\n` } : null;
  }

  function component(plugin, kind, name, file, invocation, fields) {
    if (!NAME.test(name)) { report(file, 1, `"${name}" is not a valid component name`); return []; }
    const parsed = readFrontmatter(file, name);
    if (!parsed) return [];
    const id = `${plugin}.${kind}.${name}`;
    files.set(`bodies/${id}.md`, parsed.body);
    const details = {};
    for (const f of fields) if (f in parsed.data) details[f] = Array.isArray(parsed.data[f]) ? parsed.data[f].join(', ') : String(parsed.data[f]);
    return [{
      id, kind, name, plugin, fullName: `${plugin}:${name}`, description: parsed.data.description.trim(),
      invocation: invocation(parsed.data), details, sourcePath: file, body: `bodies/${id}.md`,
    }];
  }

  function readSkills(plugin, dir) {
    return list(`${dir}/skills`).filter((e) => e.isDirectory()).flatMap((e) => component(
      plugin, 'skill', e.name, `${dir}/skills/${e.name}/SKILL.md`,
      (d) => (d['disable-model-invocation'] ? 'user-only' : d['user-invocable'] === false ? 'model-only' : 'user-and-model'),
      ['argument-hint', 'allowed-tools'],
    ));
  }

  function readAgents(plugin, dir) {
    return list(`${dir}/agents`).flatMap((e) => {
      const file = `${dir}/agents/${e.name}`;
      if (e.isDirectory()) { report(file, 1, 'the catalog reads agents only from the agents folder itself'); return []; }
      if (!e.name.endsWith('.md')) return [];
      return component(plugin, 'agent', e.name.slice(0, -3), file, () => 'agent', ['tools', 'disallowedTools', 'model', 'effort', 'maxTurns']);
    });
  }

  function readHooks(plugin, dir) {
    const file = `${dir}/hooks/hooks.json`;
    if (!exists(file)) return [];
    const config = readJson(file);
    if (!config) return [];
    if (!isObject(config.hooks) || !Object.keys(config.hooks).length) { report(file, 1, 'hooks is missing or empty'); return []; }
    return Object.entries(config.hooks).flatMap(([event, groups]) => {
      const valid = /^[A-Za-z]+$/.test(event) && Array.isArray(groups) && groups.length > 0
        && groups.every((g) => (g?.matcher === undefined || typeof g.matcher === 'string') && Array.isArray(g?.hooks) && g.hooks.length > 0
          && g.hooks.every((h) => h?.type === 'command' && isText(h.command) && (h.args === undefined || (Array.isArray(h.args) && h.args.every((a) => typeof a === 'string')))));
      if (!valid) { report(file, 1, `hook "${event}": the catalog can show only command hooks with a command and a text matcher`); return []; }
      return [{
        id: `${plugin}.hook.${event}`, kind: 'hook', name: event, plugin, fullName: `${plugin}:${event}`,
        description: isText(config.description) ? config.description : `Runs on ${event}.`,
        invocation: 'automatic',
        details: { event, groups: groups.map((g) => ({ matcher: g.matcher || '*', commands: g.hooks.map((h) => [h.command, ...(h.args ?? [])].join(' ')) })) },
        sourcePath: file,
      }];
    });
  }

  // Dependencies: every one is in the marketplace, fits the range, and there is no cycle.
  const byName = new Map(plugins.map((p) => [p.name, p]));
  const direct = new Map();
  for (const p of plugins) {
    const valid = [];
    for (const { name, range } of p.dependencies) {
      const target = byName.get(name);
      if (!target) report(p.manifestFile, 1, `dependency "${name}" is not in this marketplace`);
      else if (typeof range !== 'string' || !semver.validRange(range)) report(p.manifestFile, 1, `dependency "${name}" has an invalid range`);
      else {
        if (!semver.satisfies(target.version, range)) report(p.manifestFile, 1, `dependency "${name}" ${range} does not accept the current version ${target.version}`);
        valid.push({ name, range });
      }
    }
    direct.set(p.name, valid);
  }
  const findCycle = (name, trail = []) => (trail.includes(name)
    ? [...trail.slice(trail.indexOf(name)), name]
    : direct.get(name).map((d) => findCycle(d.name, [...trail, name])).find(Boolean));
  const cycle = plugins.map((p) => findCycle(p.name)).find(Boolean);
  if (cycle) report(byName.get(cycle[0]).manifestFile, 1, `dependency cycle: ${cycle.join(' -> ')}`);
  else {
    for (const p of plugins) {
      const own = direct.get(p.name).map((d) => ({ ...d, direct: true }));
      const queue = [...own];
      const seen = new Set(own.map((d) => d.name));
      const indirect = [];
      while (queue.length) {
        for (const d of direct.get(queue.shift().name)) {
          if (seen.has(d.name)) continue;
          seen.add(d.name);
          indirect.push({ ...d, direct: false });
          queue.push(d);
        }
      }
      p.dependencies = [...own, ...indirect];
      p.usedBy = plugins.filter((o) => direct.get(o.name).some((d) => d.name === p.name)).map((o) => o.name);
    }
  }

  const repositories = new Set(plugins.map((p) => p.repository));
  if (repositories.size > 1) report(marketplaceFile, 1, `plugins name different repositories: ${[...repositories].join(', ')}`);

  const releases = readReleases();
  if (problems.length) return { problems, warnings, files: null };

  const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
  const count = (kind) => artifacts.filter((a) => a.kind === kind).length;
  files.set('index.json', json({
    schemaVersion: SCHEMA_VERSION,
    commit,
    marketplace: { name: marketplace.name, description: marketplace.description, owner: marketplace.owner.name, repository: plugins[0].repository },
    plugins: plugins.map(({ manifestFile, changelog, repository, ...p }) => p),
    artifacts,
  }));
  files.set('releases.json', json({ schemaVersion: SCHEMA_VERSION, commit, plugins: releases }));
  files.set('stats.json', json({
    schemaVersion: SCHEMA_VERSION,
    commit,
    counts: {
      plugins: plugins.length, skills: count('skill'), agents: count('agent'), hooks: count('hook'),
      releases: Object.values(releases).reduce((n, r) => n + r.releases.length, 0),
    },
  }));
  return { problems, warnings, files };

  function versionAt(ref, plugin) {
    // The folder of the plugin may have been another one at that time.
    let folder = plugin.sourcePath;
    try {
      const { source } = JSON.parse(tryGit('show', `${ref}:${marketplaceFile}`)).plugins.find((p) => p.name === plugin.name);
      folder = path.posix.normalize(source).replace(/\/$/, '');
    } catch { /* no readable entry there: the current folder is the best guess */ }
    const text = tryGit('show', `${ref}:${folder}/.claude-plugin/plugin.json`);
    if (text === null) return null;
    try { return JSON.parse(text).version ?? 'none'; } catch { return 'unreadable'; }
  }

  function readReleases() {
    const result = {};
    if (!commit) return result;
    const tags = new Map(plugins.map((p) => [p.name, []]));
    const format = '%(refname:strip=2)%09%(creatordate:short)%09%(objectname)%09%(*objectname)';
    for (const line of git('for-each-ref', `--format=${format}`, 'refs/tags').split('\n').filter(Boolean)) {
      const [tag, date, object, peeled] = line.split('\t');
      const match = /^(.+?)--v(.*)$/.exec(tag);
      if (!match) continue;
      const [, name, version] = match;
      const plugin = byName.get(name);
      if (!plugin) { warnings.push(`tag ${tag}: no such plugin in the marketplace, skipped`); continue; }
      const target = peeled || object;
      if (!/^\d/.test(version) || !semver.valid(version)) { report(`tag ${tag}`, 1, 'version is not SemVer'); continue; }
      const actual = versionAt(target, plugin);
      if (actual !== version) { report(`tag ${tag}`, 1, `plugin.json at this tag has version ${actual ?? 'none'}`); continue; }
      tags.get(name).push({ version, tag, commit: target, date });
    }
    const stableRef = ['refs/remotes/origin/stable', 'refs/heads/stable'].find((r) => tryGit('rev-parse', '--verify', '--quiet', `${r}^{commit}`));

    for (const p of plugins) {
      const notes = changelogSections(p.changelog ?? '');
      const note = (version) => {
        const text = notes.get(version);
        if (!text && p.changelog) report(`${p.sourcePath}/CHANGELOG.md`, 1, `no section for version ${version}`);
        return text ?? '';
      };
      const own = tags.get(p.name).sort((a, b) => semver.rcompare(a.version, b.version)).map((r) => ({ ...r, notes: note(r.version) }));
      const released = (version) => own.some((r) => r.version === version);
      const stable = stableRef ? versionAt(stableRef, p) : null;
      if (stable !== null && !released(stable)) report(`branch stable`, 1, `${p.name} ${stable} has no release tag`);
      const currentReleased = released(p.version);
      result[p.name] = {
        current: p.version,
        currentReleased,
        latest: own.find((r) => !semver.prerelease(r.version))?.version ?? null,
        stable,
        unreleasedNotes: currentReleased || !semver.valid(p.version) ? null : note(p.version),
        releases: own,
      };
    }
    return result;
  }
}

/** Splits a changelog into version -> text of its `## <version>` section. */
function changelogSections(text) {
  const sections = new Map();
  let current = null;
  let fence = null;
  for (const line of text.split('\n')) {
    const mark = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (mark && !fence) fence = mark;
    else if (mark && mark[0] === fence[0] && mark.length >= fence.length) fence = null;
    const heading = fence ? null : /^##\s+(.*)$/.exec(line);
    if (heading) {
      current = /^\[?v?(\d+\.\d+\.\d+[\w.+-]*)\]?/.exec(heading[1])?.[1] ?? null;
      if (current) sections.set(current, []);
    } else if (current) sections.get(current).push(line);
  }
  return new Map([...sections].map(([version, lines]) => [version, lines.join('\n').trim()]));
}

function main(args) {
  const option = (name, fallback) => {
    const i = args.indexOf(name);
    return i >= 0 && args[i + 1] ? path.resolve(args[i + 1]) : fallback;
  };
  const root = option('--root', path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
  const out = option('--out', path.join(root, 'site', 'public'));

  // Old output goes first: a failed build must not leave data that looks current.
  for (const name of ['index.json', 'releases.json', 'stats.json', 'bodies']) fs.rmSync(path.join(out, name), { recursive: true, force: true });

  const { problems, warnings, files } = buildCatalog(root);
  for (const w of warnings) console.warn(`warning: ${w}`);
  if (problems.length) {
    console.error(problems.join('\n'));
    console.error(`\n${problems.length} problem(s), nothing written`);
    return 1;
  }
  fs.mkdirSync(path.join(out, 'bodies'), { recursive: true });
  for (const [name, text] of files) fs.writeFileSync(path.join(out, name), text);
  const { counts } = JSON.parse(files.get('stats.json'));
  console.log(`ok: ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ')}`);
  return 0;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) process.exitCode = main(process.argv.slice(2));
