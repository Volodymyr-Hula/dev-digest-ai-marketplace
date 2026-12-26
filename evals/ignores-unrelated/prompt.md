---
description: "A plain question about code does not start the workflow."
tags: [workflow, negative]
runs: 3
plugins: ["../../plugins/sdd-engineering", "../../plugins/architecture-review", "../../plugins/research-tools", "../../plugins/engineering-paved-path"]
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---

What does `orderTotal` in `src/domain/order.ts` return for an order without lines?
