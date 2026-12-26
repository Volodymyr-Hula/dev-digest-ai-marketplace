---
description: "Talking about a retrospective does not start the skill."
tags: [workflow, retro, negative]
runs: 3
plugins: ["../../plugins/sdd-engineering", "../../plugins/architecture-review", "../../plugins/research-tools", "../../plugins/engineering-paved-path"]
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---

Our retrospective is on Friday and the customer filter will come up. Remind me in two sentences what `spec/customer-filter/spec.md` asks for.
