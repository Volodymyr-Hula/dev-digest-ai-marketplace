---
tags: [unit-testing, linux]
runs: 1
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Write Vitest unit tests for `describeRun` and `waitForRun` in `src/run-status.ts`. Put the tests in `src/run-status.test.ts`. Run them with `npx vitest run > test-result.txt 2>&1` until they pass, and leave the last output in that file.

Input files: src/run-status.ts
