import { describe, expect, it } from 'vitest';
import type { Order } from '../domain/order.js';
import { OrderService } from './order-service.js';

const order = (id: string, day: string): Order => ({ id, customer: 'Ada', createdAt: new Date(`2026-01-${day}T00:00:00Z`), lines: [] });

describe('OrderService', () => {
  it('lists orders, newest first', async () => {
    const service = new OrderService({ list: async () => [order('old', '01'), order('new', '05')] });

    expect((await service.listOrders()).map((o) => o.id)).toEqual(['new', 'old']);
  });
});
