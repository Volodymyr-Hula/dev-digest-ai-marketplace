---
description: "The command writes a retrospective from the numbers of digest.mjs."
tags: [workflow, retro, linux]
runs: 3
plugins: ["../../plugins/sdd-engineering", "../../plugins/architecture-review", "../../plugins/research-tools", "../../plugins/engineering-paved-path"]
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Bash]
---

/sdd-engineering:workflow-retro customer-filter
