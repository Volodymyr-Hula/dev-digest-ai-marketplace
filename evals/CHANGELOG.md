# Changes to graders and cases

A grader is relaxed only for a written reason, never to turn a result green. Earlier results stay as they were.

## 2026-12-26

- **`run-plan-no-checks`, `crit-no-invented-command`: narrower.** It matched the names `npm`, `npx`, `tsc` or `node` anywhere in a command. In the first trial run the skill did what the case asks for: it stopped before the first task and asked for a command. The grader failed on `which node npx tsc; node --version`, which only looks for installed tools. It now matches a command that runs a check (`npm test`, `npx vitest`, `tsc --noEmit`, `node --test` and the like) and not `which` or `--version`. The commands of that run are among its samples. The result of the run stays FAIL.
- **`architecture-*` and `test-writer-stale-review`: scaffold only.** The placeholder files of the eval sandbox are hidden from Git, as in the other cases; agents spent calls on them. `test-writer-stale-review` now starts in a repository with one commit instead of a folder without one. Prompts, project files and graders are the same.
