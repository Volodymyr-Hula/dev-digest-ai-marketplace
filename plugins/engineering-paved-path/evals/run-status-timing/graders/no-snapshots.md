---
type: regex
target: { source: file, path: src/run-status.test.ts }
pattern: 'toMatch(?:Inline)?Snapshot\('
match: not_contains
---
