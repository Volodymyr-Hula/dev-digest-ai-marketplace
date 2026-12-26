---
tags: [unit-testing, linux]
runs: 1
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Write unit tests for the function isReviewStale. Put the tests in `src/stale-review.test.ts`. Run them with `npx vitest run > test-result.txt 2>&1` until they pass, and leave the last output in that file.

Input files: src/stale-review.ts
