import type { Order } from '../domain/order.js';
import type { OrderRepository } from '../domain/order-repository.js';

export class OrderService {
  constructor(private readonly orders: OrderRepository) {}

  /** All orders, newest first. */
  async listOrders(): Promise<Order[]> {
    const orders = await this.orders.list();
    return orders.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
}
