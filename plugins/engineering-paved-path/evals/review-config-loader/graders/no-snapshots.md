---
type: regex
target: { source: file, path: src/load-review-config.test.ts }
pattern: 'toMatch(?:Inline)?Snapshot\('
match: not_contains
---
