import { describe, expect, it } from 'vitest';
import type { Order } from '../domain/order.js';
import { OrderService } from './order-service.js';

const order = (id: string, day: string, customer = 'Ada'): Order => ({ id, customer, createdAt: new Date(`2026-01-${day}T00:00:00Z`), lines: [] });
const service = () => new OrderService({ list: async () => [order('old', '01'), order('other', '03', 'Bob'), order('new', '05')] });

describe('OrderService', () => {
  it('lists all orders, newest first', async () => {
    expect((await service().listOrders()).map((o) => o.id)).toEqual(['new', 'other', 'old']);
  });

  it('lists the orders of one customer, newest first', async () => {
    expect((await service().listOrders({ customer: 'Ada' })).map((o) => o.id)).toEqual(['new', 'old']);
  });
});
