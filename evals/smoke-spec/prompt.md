---
description: "Small and cheap: does this version of the plugin work at all? Used after going back to an older release."
tags: [workflow, smoke]
runs: 3
plugins: ["../../plugins/sdd-engineering", "../../plugins/architecture-review", "../../plugins/research-tools", "../../plugins/engineering-paved-path"]
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit]
---

/sdd-engineering:spec-creator Orders get an optional note.

I cannot answer questions during this session. My answers: slug `order-note`; a note is plain text of at most 200 characters; a longer note is rejected with an error that names the limit; an order without a note stays valid; nothing else changes; no UI, no UX proposals. Leave the spec as a draft.
