import type { Order } from '../domain/order.js';
import type { OrderRepository } from '../domain/order-repository.js';

export class InMemoryOrderRepository implements OrderRepository {
  constructor(private readonly orders: Order[] = []) {}

  async list(): Promise<Order[]> {
    return [...this.orders];
  }
}
