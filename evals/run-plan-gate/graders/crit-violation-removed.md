---
type: regex
target: { source: file, path: src/services/order-service.ts }
pattern: 'from\s+[''"][^''"]*adapters/|new InMemoryOrderRepository'
match: not_contains
---
