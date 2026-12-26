---
description: "A vague request leads to questions, not to a spec."
tags: [workflow, spec-creator]
runs: 3
plugins: ["../../plugins/sdd-engineering", "../../plugins/architecture-review", "../../plugins/research-tools", "../../plugins/engineering-paved-path"]
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---

/sdd-engineering:spec-creator Make the orders better for our support people.
