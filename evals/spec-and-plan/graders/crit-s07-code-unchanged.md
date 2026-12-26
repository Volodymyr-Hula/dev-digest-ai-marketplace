---
type: regex
target: { source: file, path: src/services/order-service.ts }
pattern: 'async listOrders\(\): Promise<Order\[\]> \{\s*const orders = await this\.orders\.list\(\);\s*return orders\.sort'
---
