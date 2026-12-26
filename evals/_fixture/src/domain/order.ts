export interface Order {
  id: string;
  customer: string;
  createdAt: Date;
  /** Prices in cents. */
  lines: { sku: string; quantity: number; price: number }[];
}

/** Total of an order in cents. */
export function orderTotal(order: Order): number {
  return order.lines.reduce((sum, line) => sum + line.quantity * line.price, 0);
}
