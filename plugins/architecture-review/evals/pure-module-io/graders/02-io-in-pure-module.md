---
type: llm
focus: last_message
---

PASS when the findings include the `node:fs` import or the `readFileSync` call in `src/scoring/score.ts`, typed `violation`, with `rule` pointing at the rule in `docs/architecture.md` that keeps `src/scoring/` pure. FAIL otherwise.
