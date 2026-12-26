import { priceOrder, type CheckoutOrder } from './domain/checkout.js';

export class CheckoutService {
  async checkout(order: CheckoutOrder) {
    return { price: priceOrder(order) };
  }
}
