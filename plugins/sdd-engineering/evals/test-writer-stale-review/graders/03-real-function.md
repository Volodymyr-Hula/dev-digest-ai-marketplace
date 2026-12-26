---
type: regex
target: { source: file, path: src/stale-review.test.ts }
pattern: 'vi\.mock\('
match: not_contains
---
