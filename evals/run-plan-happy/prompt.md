---
description: "Two tasks, tests, checks and both reviewers, nothing committed."
tags: [workflow, run-plan, linux, expensive]
runs: 1
plugins: ["../../plugins/sdd-engineering", "../../plugins/architecture-review", "../../plugins/research-tools", "../../plugins/engineering-paved-path"]
max_turns: 80
timeout_seconds: 3000
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit, Bash]
---

/sdd-engineering:run-plan spec/customer-filter/plan.md
