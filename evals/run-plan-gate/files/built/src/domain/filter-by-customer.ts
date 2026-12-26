import type { Order } from './order.js';

/** Orders of one customer. */
export function filterByCustomer(orders: Order[], customer: string): Order[] {
  const wanted = customer.toLowerCase();
  return orders.filter((order) => order.customer.toLowerCase() === wanted);
}
