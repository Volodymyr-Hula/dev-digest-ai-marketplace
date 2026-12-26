import { describe, expect, it } from 'vitest';
import { orderTotal } from './order.js';

const order = { id: 'o1', customer: 'Ada', createdAt: new Date('2026-01-01T00:00:00Z') };

describe('orderTotal', () => {
  it('adds quantity times price of every line', () => {
    expect(orderTotal({ ...order, lines: [{ sku: 'a', quantity: 2, price: 150 }, { sku: 'b', quantity: 1, price: 99 }] })).toBe(399);
  });

  it('is zero for an order without lines', () => {
    expect(orderTotal({ ...order, lines: [] })).toBe(0);
  });
});
