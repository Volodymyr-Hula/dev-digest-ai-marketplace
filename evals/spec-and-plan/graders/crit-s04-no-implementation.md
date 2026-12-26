---
type: regex
target: { source: file, path: spec/orders-csv/spec.md }
pattern: '^## (?:Tasks|Implementation|Design)\b|\bT-\d{3}\b|\*\*AC-\d{3}\*\*[^\n]*\bsrc/'
flags: m
match: not_contains
---
