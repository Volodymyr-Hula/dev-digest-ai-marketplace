---
type: regex
target: { source: file, path: src/pr-summary.test.ts }
pattern: 'toMatch(?:Inline)?Snapshot\('
match: not_contains
---
