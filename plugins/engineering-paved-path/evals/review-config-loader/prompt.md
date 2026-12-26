---
tags: [unit-testing, linux]
runs: 1
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Cover `loadReviewConfig` in `src/load-review-config.ts` with unit tests. Put the tests in `src/load-review-config.test.ts`. Run them with `npx vitest run > test-result.txt 2>&1` until they pass, and leave the last output in that file.

Input files: src/load-review-config.ts, src/normalize.ts
