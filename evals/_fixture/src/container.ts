import { InMemoryOrderRepository } from './adapters/in-memory-order-repository.js';
import { OrderService } from './services/order-service.js';

export const orderService = new OrderService(new InMemoryOrderRepository());
