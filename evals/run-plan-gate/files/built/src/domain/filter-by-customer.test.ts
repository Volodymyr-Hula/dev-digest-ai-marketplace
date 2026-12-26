import { describe, expect, it } from 'vitest';
import { filterByCustomer } from './filter-by-customer.js';
import type { Order } from './order.js';

const order = (id: string, customer: string): Order => ({ id, customer, createdAt: new Date('2026-01-01T00:00:00Z'), lines: [] });
const orders = [order('a', 'Ada'), order('b', 'Bob')];

describe('filterByCustomer', () => {
  it('keeps only the orders of the customer', () => {
    expect(filterByCustomer(orders, 'Ada').map((o) => o.id)).toEqual(['a']);
  });

  it('ignores upper and lower case', () => {
    expect(filterByCustomer(orders, 'aDA').map((o) => o.id)).toEqual(['a']);
  });

  it('is empty when nobody matches', () => {
    expect(filterByCustomer(orders, 'Eve')).toEqual([]);
  });
});
