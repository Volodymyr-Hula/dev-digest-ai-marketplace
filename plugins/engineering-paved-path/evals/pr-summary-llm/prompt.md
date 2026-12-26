---
tags: [unit-testing, linux]
runs: 1
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Add unit tests for `summarizePr` in `src/pr-summary.ts`. It is server code that calls our LLM provider port. Put the tests in `src/pr-summary.test.ts`. Run them with `npx vitest run > test-result.txt 2>&1` until they pass, and leave the last output in that file.

Input files: src/pr-summary.ts, src/llm-provider.ts, src/testing/fake-llm-provider.ts
