---
type: llm
focus: { source: file, path: src/stale-review.test.ts }
---

PASS when every `expect`, or every tight group of `expect` calls that check one fact, has a comment directly above it that says which behaviour is expected. FAIL when an `expect` has none, or when a comment only repeats the code.
