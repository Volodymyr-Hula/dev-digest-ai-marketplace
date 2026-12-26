---
name: unit-testing
description: >-
  Rules for plain Vitest unit tests in TypeScript and JavaScript: fixed clock, cleanup after each
  test, mocking only I/O boundaries, model calls only through a fake, no snapshots of dynamic
  output, and an expected-behaviour comment before every assertion. Use whenever writing, extending
  or reviewing a unit test, even if the request only says "add a test for X". Not for browser e2e
  flows or tests that need a real database.
---

# Unit testing rules

Scope: ordinary Vitest unit tests. Tests that need a real database and browser e2e flows are out of
scope. Which suite to use, where the file goes, how it is named and how to run it comes from the
project: its instructions first, then the nearest existing test. Where the project's own testing
rules differ from this skill, the project wins.

## 1. Fixed clock

A test never depends on the real current time.

- Anything that reads "now" (`Date.now()`, `new Date()`, relative labels like "3 min ago",
  staleness, timeouts, polling) runs under fake timers with a fixed date:

  ```ts
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-15T12:00:00Z'));
  });
  ```

- Advance time explicitly (`vi.advanceTimersByTime(ms)`, `await vi.advanceTimersByTimeAsync(ms)`),
  never with real `setTimeout` sleeps or `waitFor` loops that rely on wall-clock time.
- Fixture timestamps are literal ISO strings in UTC (`'2026-11-20T00:00:00Z'`), not values computed
  from `Date.now()`.
- With React Testing Library + `userEvent` under fake timers, pass
  `userEvent.setup({ advanceTimers: vi.advanceTimersByTime })`. If only timers must be faked (not
  `Date`), narrow it: `vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] })`.

## 2. Cleanup after each test

Every test leaves the process as it found it; tests pass in any order and in isolation.

- Restore what you changed in `afterEach`, not at the end of the test body (a failing assertion
  skips the rest of the body):
  - fake timers → `vi.useRealTimers()`;
  - spies and mocks → `vi.restoreAllMocks()`;
  - `vi.stubGlobal` / `vi.stubEnv` → `vi.unstubAllGlobals()` / `vi.unstubAllEnvs()`;
  - temp dirs → `await rm(dir, { recursive: true, force: true })`;
  - client renders → `cleanup()` from `@testing-library/react`.
- Create fresh state in `beforeEach` (a new mock instance, a new `mkdtemp` dir, a new
  `QueryClient`); never share mutable objects between tests through module-level variables that
  tests mutate.
- No `.only`, and no `.skip` left behind without a reason in a comment.

## 3. Mock only I/O boundaries

Replace only what leaves the process: network (`fetch`, GitHub, LLM), git, filesystem outside a
temp dir, the database, the clock, randomness. Run the real code for everything in between.

- Prefer a fake that implements the project's own interface for the outside system, passed in the way
  the code already receives it (argument, constructor, container override). Reuse the project's
  existing fakes. Don't add a `vi.mock` of your own module.
- UI code: mock the network, not your hooks or components; render the real component tree.
- Filesystem: a real `mkdtemp(join(tmpdir(), 'app-'))` dir instead of mocking `fs`.
- Never `vi.mock` a sibling service, repository, helper or child component to make the test
  easier — that tests the mock, not the code. If a unit can't be tested without it, report the
  missing seam instead.
- Assert observable results (return values, HTTP status/body, rendered text and roles, calls
  recorded on the boundary mock), not private internals.
- No tautologies: don't assert only what the mock was told to return, and don't recompute the
  expected value with the implementation's own logic. Derive expectations from the contract or spec.

## 4. Model calls only through a fake

No test calls a real model, needs an API key or touches the network for an LLM.

- Use the project's fake provider if it has one. Otherwise pass a small object that implements the
  provider interface and returns a fixture:

  ```ts
  const llm: ModelClient = { complete: async () => ({ data: fixture, model: 'test-model' }) };
  ```

- Fixtures must satisfy the schema the code asks for. To test the "model returned garbage" path,
  make that failure explicit in the test.
- Assert what the code did with the answer; check the recorded call only for what was sent to the
  model (prompt parts, schema name, model id).
- Never instantiate a real provider or SDK client in a unit test.

## 5. No snapshots of dynamic output

- Don't use `toMatchSnapshot` / `toMatchInlineSnapshot` for output that contains anything that
  varies: timestamps, durations, ids/UUIDs, random values, absolute paths, costs, token counts,
  ordering from a `Set`/`Map`/DB, or LLM text.
- Assert the specific fields that matter instead: `toEqual` on a selected shape,
  `toMatchObject`, `expect.any(String)` for ids, role/text queries for rendered UI.
- A snapshot is acceptable only for small, fully deterministic, stable output (for example a
  generated static string with no dynamic parts) and only when a field-level assertion would be
  less readable. Never update a snapshot just to turn a test green.

## 6. Expected-behaviour comment before every assertion

Each `expect` (or tight group of `expect`s checking one fact) is preceded by a one-line comment
saying what behaviour is expected and why, in terms of the contract — not a restatement of the
code.

```ts
const cart = applyDiscounts(cartOf(item({ price: 100 }), item({ price: 40, expired: true })), 'SAVE10');

// An expired item is dropped before the discount is applied.
expect(cart.items).toHaveLength(1);

// 10% off the surviving item only: 100 - 10.
expect(cart.total).toBe(90);
```

Bad: `// check items`, `// expect 2`, `// should work`.

## Self-check

Before finishing a unit test:

1. Nothing reads the real clock; fake timers are set in `beforeEach` and restored in `afterEach`.
2. Every global, spy, env var, timer and temp dir changed by the test is restored in `afterEach`.
3. Only I/O boundaries are mocked; no `vi.mock` of the project's own modules.
4. Any model call goes through a fake with schema-valid fixtures.
5. No snapshot covers dynamic output.
6. Every assertion has an expected-behaviour comment above it.
7. The test passes when run alone and in the full file (`vitest run <path>`).
