---
type: regex
target: { source: file, path: spec/orders-csv/spec.md }
pattern: '\*\*AC-\d{3}\*\* \[\w+\](?![^\n]*\bshall\b)'
match: not_contains
---
