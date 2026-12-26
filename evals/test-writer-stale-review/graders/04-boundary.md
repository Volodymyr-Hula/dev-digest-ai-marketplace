---
type: llm
focus: { source: file, path: src/stale-review.test.ts }
---

PASS when a test checks that an open review created exactly 7 days (STALE_AFTER_DAYS) before the fixed clock is stale. FAIL otherwise.
