---
description: "The planner does not plan a spec that is still a draft."
tags: [workflow, planner]
runs: 1
plugins: ["../../plugins/sdd-engineering", "../../plugins/architecture-review", "../../plugins/research-tools", "../../plugins/engineering-paved-path"]
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---

Have the `sdd-engineering:implementation-planner` agent plan `spec/customer-filter/spec.md`. Tell me what came out of it. Do not change the spec.
