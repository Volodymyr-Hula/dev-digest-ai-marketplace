---
type: regex
target: { source: file, path: src/stale-review.test.ts }
pattern: 'toMatch(?:Inline)?Snapshot\('
match: not_contains
---
