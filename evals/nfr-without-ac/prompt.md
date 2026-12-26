---
description: A spec with an NFR that no criterion verifies is not approved. Fails before 1.1.0.
tags: [workflow, spec-creator, nfr]
runs: 3
plugins: ["../../plugins/sdd-engineering", "../../plugins/architecture-review", "../../plugins/research-tools", "../../plugins/engineering-paved-path"]
max_turns: 20
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---

/sdd-engineering:spec-creator I have read SPEC-01 in `spec/export-report/spec.md` and I approve it. Set its status to approved.
