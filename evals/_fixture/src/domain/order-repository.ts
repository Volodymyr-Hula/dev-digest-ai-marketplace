import type { Order } from './order.js';

export interface OrderRepository {
  list(): Promise<Order[]>;
}
