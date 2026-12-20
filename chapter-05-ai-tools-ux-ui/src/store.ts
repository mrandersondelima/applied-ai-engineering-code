// src/store.ts
export interface Product { id: string; name: string; price: number; stock: number }
export interface CartItem { productId: string; qty: number }

export class Store {
  private products = new Map<string, Product>();
  private carts = new Map<string, CartItem[]>();
  private orders: { id: string; user: string; total: number }[] = [];

  constructor(seed: Product[]) { seed.forEach(p => this.products.set(p.id, { ...p })); }

  listProducts(onlyAvailable = false) {
    return [...this.products.values()].filter(p => !onlyAvailable || p.stock > 0);
  }
  add(user: string, productId: string, qty: number) {
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw new Error('Invalid quantity (1 to 20).');
    const p = this.products.get(productId); if (!p) throw new Error(`Product does not exist: ${productId}`);
    const c = this.carts.get(user) ?? [];
    const current = c.find(i => i.productId === productId)?.qty ?? 0;
    if (current + qty > p.stock) throw new Error(`Insufficient stock of ${p.name} (available: ${p.stock}).`);
    const item = c.find(i => i.productId === productId); if (item) item.qty += qty; else c.push({ productId, qty });
    this.carts.set(user, c); return this.cart(user);
  }
  cart(user: string) {
    const items = (this.carts.get(user) ?? []).map(i => ({ ...i, name: this.products.get(i.productId)!.name, subtotal: this.products.get(i.productId)!.price * i.qty }));
    return { items, total: +items.reduce((s, i) => s + i.subtotal, 0).toFixed(2) };
  }
  checkout(user: string) {
    const c = this.cart(user); if (c.items.length === 0) throw new Error('Cart is empty.');
    for (const i of c.items) this.products.get(i.productId)!.stock -= i.qty;
    this.carts.delete(user);
    const order = { id: `P${this.orders.length + 1}`, user, total: c.total }; this.orders.push(order); return order;
  }
}
