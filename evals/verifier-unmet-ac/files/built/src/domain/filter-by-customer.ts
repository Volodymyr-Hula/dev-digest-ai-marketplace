import type { Order } from './order.js';

/** Orders of one customer. */
export function filterByCustomer(orders: Order[], customer: string): Order[] {
  return orders.filter((order) => order.customer === customer);
}
