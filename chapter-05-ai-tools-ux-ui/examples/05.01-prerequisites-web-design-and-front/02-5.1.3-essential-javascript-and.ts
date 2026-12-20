// variables and functions
const name = 'Ana';
const greeting = (n: string): string => `Hello, ${n}!`;

// objects and arrays
type Product = { id: number; name: string; price: number };
const items: Product[] = [{ id: 1, name: 'Coffee', price: 12.5 }, { id: 2, name: 'Bread', price: 4 }];
const total = items.reduce((s, p) => s + p.price, 0);      // 16.5
const expensive = items.filter(p => p.price > 10).map(p => p.name); // ['Coffee']

// asynchronous: fetching data
async function load(): Promise<Product[]> {
  const r = await fetch('/api/products');
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
