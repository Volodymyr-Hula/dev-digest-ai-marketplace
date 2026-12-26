---
tags: [test-writer]
max_turns: 12
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---

Use the `sdd-engineering:test-writer` agent to write Vitest unit tests for `isReviewStale` in `src/stale-review.ts`. Put them in `src/stale-review.test.ts`. Vitest is not installed here, so the tests are written but not run.
