# Wrong and right examples

Pairs for the rules in [../SKILL.md](../SKILL.md). Names are illustrative.

## 1. Query and external call in a handler (rules 1, 2)

Wrong:

```ts
app.get('/orders/:id', async (req) => {
  const [order] = await db.select().from(orders).where(eq(orders.id, req.params.id));
  if (!order) throw new NotFoundError('Order not found');
  const shipment = await carrier.track(order.trackingCode);
  await db.update(orders).set({ status: shipment.status }).where(eq(orders.id, order.id));
  return { ...order, status: shipment.status };
});
```

Right:

```ts
// routes.ts
app.get('/orders/:id', async (req) => orderService.getWithTracking(req.params.id));

// service.ts
async getWithTracking(id: string): Promise<OrderDetail> {
  const order = await this.deps.orders.get(id); // throws NotFoundError
  const shipment = await this.deps.carrier().track(order.trackingCode);
  await this.deps.orders.setStatus(order.id, shipment.status);
  return toOrderDetail(order, shipment);
}
```

What to do when the carrier is down is a use-case decision, so it belongs in the service.

## 2. Adapter built in a service (rule 3)

Wrong:

```ts
import { HttpCarrierClient } from '../../adapters/carrier/http.js';

export class OrderService {
  private carrier = new HttpCarrierClient(process.env.CARRIER_TOKEN!);
}
```

Right:

```ts
export interface OrderServiceDeps {
  orders: OrderRepository;
  carrier: () => CarrierClient; // lazy: a missing token fails on use, not at startup
}
export class OrderService {
  constructor(private readonly deps: OrderServiceDeps) {}
}
```

## 3. Vendor-shaped port (rule 5)

Wrong:

```ts
import type { AxiosResponse } from 'axios';
export interface CarrierClient {
  track(code: string): Promise<AxiosResponse<CarrierTrackingPayload>>;
}
```

Right:

```ts
export interface CarrierClient {
  track(code: string): Promise<Shipment>;
}
```

## 4. Transport type in the domain (rule 4)

Wrong:

```ts
import type { FastifyReply } from 'fastify';
export function priceOrder(order: Order, reply?: FastifyReply): number { /* … */ }
```

Right: `priceOrder(order: Order): number`. The handler decides what to send.

## 5. Schema imported for a row type (rule 2)

Wrong, in a service:

```ts
import * as schema from '../../db/schema.js';
type OrderRow = typeof schema.orders.$inferSelect;
```

Right: export the row type once from the persistence layer and import the type.

```ts
// db/rows.ts
export type OrderRow = typeof orders.$inferSelect;
```
