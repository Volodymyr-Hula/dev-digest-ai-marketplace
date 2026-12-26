// Every pattern of the eval graders is tried on text that must pass and text that must fail, so that a
// paid run does not find a broken grader. Samples: tests/fixtures/grader-samples.json.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const samples = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/grader-samples.json'), 'utf8'));
const field = (text, name) => {
  const value = new RegExp(`^${name}:\\s*(.*)$`, 'm').exec(text)?.[1];
  return value?.startsWith("'") ? value.slice(1, -1).replaceAll("''", "'") : value;
};

const found = new Set();
for (const suite of ['evals', 'plugins/engineering-paved-path/evals']) {
  for (const name of fs.readdirSync(path.join(root, suite))) {
    const graders = path.join(root, suite, name, 'graders');
    if (name.startsWith('_') || !fs.existsSync(graders)) continue;
    for (const file of fs.readdirSync(graders)) {
      const text = fs.readFileSync(path.join(graders, file), 'utf8');
      const pattern = field(text, 'pattern') ?? field(text, 'input_match');
      if (pattern === undefined) continue;
      const id = `${suite}/${name}`;
      const grader = path.basename(file, '.md');
      found.add(`${id} ${grader}`);
      test(`${id}: ${grader}`, () => {
        const sample = samples[id]?.[grader];
        assert.ok(sample?.pass.length && sample.fail.length, 'needs a passing and a failing sample');
        const regex = new RegExp(pattern, field(text, 'flags') ?? '');
        const wanted = field(text, 'match') !== 'not_contains';
        for (const s of sample.pass) assert.equal(regex.test(s), wanted, `must pass: ${s}`);
        for (const s of sample.fail) assert.equal(regex.test(s), !wanted, `must fail: ${s}`);
      });
    }
  }
}

test('no samples of graders that no longer exist', () => {
  const listed = Object.entries(samples).flatMap(([id, graders]) => Object.keys(graders).map((g) => `${id} ${g}`));
  assert.deepEqual(listed.filter((l) => !found.has(l)), []);
});
