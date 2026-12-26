// Every scaffold runs in an empty folder, and the prepared projects are in the state their case describes.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scaffolds-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));

const run = (command, cwd) => new Promise((resolve) => {
  let output = '';
  const child = spawn('bash', ['-c', command], { cwd });
  child.stdout.on('data', (d) => { output += d; });
  child.stderr.on('data', (d) => { output += d; });
  child.on('close', (code) => resolve({ code, output }));
});
const scaffold = async (suite, name) => {
  const cwd = fs.mkdtempSync(path.join(tmp, `${name}-`));
  const script = path.join(root, suite, name, 'scaffold.sh').replaceAll('\\', '/');
  const { code, output } = await run(`bash '${script}'`, cwd);
  assert.equal(code, 0, output);
  return cwd;
};

describe('scaffolds', { concurrency: 4 }, () => {
  for (const suite of ['evals', 'plugins/engineering-paved-path/evals']) {
    const tools = fs.existsSync(path.join(root, suite, '_deps/node_modules'));
    for (const name of fs.readdirSync(path.join(root, suite))) {
      const file = path.join(root, suite, name, 'scaffold.sh');
      if (name.startsWith('_') || !fs.existsSync(file)) continue;
      const needsTools = /^tools$|_deps/m.test(fs.readFileSync(file, 'utf8'));
      test(`${suite}/${name}`, { skip: needsTools && !tools && `npm ci --ignore-scripts --prefix ${suite}/_deps` }, async () => {
        const cwd = await scaffold(suite, name);
        assert.ok(fs.readdirSync(cwd).length > 0);
        if (name === 'run-plan-gate') {
          assert.doesNotMatch(fs.readFileSync(path.join(cwd, 'spec/customer-filter/plan.md'), 'utf8'), /- \[ \]/);
          assert.match(fs.readFileSync(path.join(cwd, 'src/services/order-service.ts'), 'utf8'), /adapters\//);
          assert.equal((await run('git status --short', cwd)).output, '');
        }
        if (name === 'plan-refuses-draft') assert.match(fs.readFileSync(path.join(cwd, 'spec/customer-filter/spec.md'), 'utf8'), /^Status: draft$/m);
        // The violation and the unmet criterion must be the only problems, so the project's own checks are green.
        if (['run-plan-happy', 'run-plan-gate'].includes(name)) {
          const checks = await Promise.all([run('npm test', cwd), run('npm run typecheck', cwd)]);
          for (const c of checks) assert.equal(c.code, 0, c.output);
        }
      });
    }
  }
});
