---
tags: [engineering-insights]
max_turns: 15
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill]
---

I just found out why our pgvector query returned no rows: the column dimension no longer matched after we changed the embedding model. I want to record this so that we do not trip over it again.
