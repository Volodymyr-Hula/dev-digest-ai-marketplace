---
type: regex
target: { source: file, path: spec/orders-csv/plan.md }
pattern: '^## Checks(?=[\s\S]*?npm (?:run )?test)(?=[\s\S]*?npm run typecheck)'
flags: m
---
