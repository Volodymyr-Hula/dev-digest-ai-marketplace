import { InMemoryOrderRepository } from '../adapters/in-memory-order-repository.js';
import { filterByCustomer } from '../domain/filter-by-customer.js';
import type { Order } from '../domain/order.js';
import type { OrderRepository } from '../domain/order-repository.js';

export class OrderService {
  constructor(private readonly orders: OrderRepository = new InMemoryOrderRepository()) {}

  /** Orders, newest first; only those of one customer when a name is given. */
  async listOrders(filter: { customer?: string } = {}): Promise<Order[]> {
    const all = await this.orders.list();
    const orders = filter.customer === undefined ? all : filterByCustomer(all, filter.customer);
    return orders.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
}
