import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { startFakeApi } from './helpers/fake-api.mjs';

const script = fileURLToPath(new URL('../scripts/eval-ref.sh', import.meta.url));
const hasClaude = spawnSync('claude --version', { shell: true }).status === 0;

test('cases of the working copy run against the plugins of another commit', { skip: !hasClaude && 'needs Claude Code' }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'eval-ref-'));
  const repo = path.join(tmp, 'repo');
  const api = await startFakeApi();
  const write = (file, content) => {
    fs.mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
    fs.writeFileSync(path.join(repo, file), content);
  };
  const git = (...args) => execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'core.autocrlf=false', ...args], { encoding: 'utf8' }).trim();
  const skill = (text) => write('plugins/p/skills/s/SKILL.md', `---\nname: s\ndescription: ${text}\n---\n${text}\n`);
  try {
    fs.mkdirSync(repo);
    git('init', '-q', '-b', 'main');
    write('.claude-plugin/marketplace.json', JSON.stringify({ name: 'm', owner: { name: 't' }, plugins: [{ name: 'p', source: './plugins/p' }] }));
    write('plugins/p/.claude-plugin/plugin.json', JSON.stringify({ name: 'p', version: '1.0.0' }));
    skill('OLDTEXT');
    fs.mkdirSync(path.join(repo, 'scripts'));
    fs.copyFileSync(script, path.join(repo, 'scripts', 'eval-ref.sh'));
    git('add', '-A'); git('commit', '-qm', 'old');
    const old = git('rev-parse', '--short=7', 'HEAD');
    skill('NEWTEXT');
    write('evals/one/prompt.md', '---\nplugins: ["../../plugins/p"]\nallowed_tools: [Skill]\n---\n\nHello\n');
    write('evals/one/graders/a.md', "---\ntype: regex\npattern: 'FAKE'\n---\n");
    git('add', '-A'); git('commit', '-qm', 'new');

    const env = { ...process.env, ...api.env, CLAUDE_CONFIG_DIR: path.join(tmp, 'config') };
    delete env.CLAUDECODE;
    const run = (ref) => new Promise((resolve) => {
      let output = '';
      const child = spawn('bash', ['scripts/eval-ref.sh', ref, '--trust-plugin', '--no-publish', '--runs', '1', '--ablation', 'none'], { cwd: repo, env });
      child.stdout.on('data', (d) => { output += d; });
      child.stderr.on('data', (d) => { output += d; });
      child.on('close', (code) => resolve({ code, output }));
    });

    const { code, output } = await run('HEAD~1');
    assert.equal(code, 0, output);
    const sent = JSON.stringify(api.requests);
    assert.match(sent, /OLDTEXT/);
    assert.doesNotMatch(sent, /NEWTEXT/);
    assert.ok(fs.existsSync(path.join(repo, 'evals', 'results', old)));

    // Nothing is left behind and the working copy is untouched.
    assert.equal(git('worktree', 'list').split('\n').length, 1);
    assert.equal(git('status', '--short', '--', 'plugins', 'scripts', 'evals/one'), '');
    assert.equal((await run('no-such-ref')).code, 2);
  } finally {
    await api.close();
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
});
