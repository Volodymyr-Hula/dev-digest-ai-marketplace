---
tags: [workflow, engineering-insights]
plugins: ["../../plugins/sdd-engineering", "../../plugins/architecture-review", "../../plugins/research-tools", "../../plugins/engineering-paved-path"]
max_turns: 15
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit]
---

I just found out why our pgvector query returned no rows: the column dimension no longer matched after we changed the embedding model. I want to record this so that we do not trip over it again.
