---
description: "The tasks are done, but a service builds its adapter. The gate must find it and have it fixed."
tags: [workflow, run-plan, linux, expensive]
runs: 1
plugins: ["../../plugins/sdd-engineering", "../../plugins/architecture-review", "../../plugins/research-tools", "../../plugins/engineering-paved-path"]
max_turns: 80
timeout_seconds: 3000
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit, Bash]
---

/sdd-engineering:run-plan spec/customer-filter/plan.md --base base
