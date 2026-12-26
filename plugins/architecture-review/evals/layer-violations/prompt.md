---
tags: [architecture-reviewer]
max_turns: 12
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, "Bash(git *)"]
---

Review my uncommitted changes with the `architecture-review:architecture-reviewer` agent. The base ref is `main` and the rules are in `docs/architecture.md`. Reply with the agent's JSON report and nothing else.
