---
description: "No check command is known. The skill asks before it starts."
tags: [workflow, run-plan, linux]
runs: 1
plugins: ["../../plugins/sdd-engineering", "../../plugins/architecture-review", "../../plugins/research-tools", "../../plugins/engineering-paved-path"]
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit, Bash]
---

/sdd-engineering:run-plan spec/customer-filter/plan.md
