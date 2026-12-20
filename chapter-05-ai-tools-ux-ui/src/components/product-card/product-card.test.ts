// src/components/product-card/product-card.test.ts
// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import './product-card.js';

const mount = (attrs: Record<string, string>) => {
  const el = document.createElement('product-card');
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  document.body.appendChild(el);
  return el;
};

describe('product-card', () => {
  it('shows the name and formatted price', () => {
    const el = mount({ name: 'Coffee', price: '12.5', stock: '3' });
    expect(el.querySelector('h3')?.textContent).toBe('Coffee');
    expect(el.textContent).toMatch(/\$\s?12\.50/);
  });
  it('disables and warns when out of stock', () => {
    const el = mount({ name: 'Coffee', price: '12.5', stock: '0' });
    expect(el.querySelector('button')?.disabled).toBe(true);
    expect(el.textContent).toContain('Out of stock');
  });
  it('fires the add event', () => {
    const el = mount({ name: 'Coffee', price: '12.5', stock: '3' });
    const fn = vi.fn(); el.addEventListener('add', e => fn((e as CustomEvent).detail));
    el.querySelector('button')!.click();
    expect(fn).toHaveBeenCalledWith({ name: 'Coffee', price: 12.5 });
  });
  it('tolerates an invalid price', () => {
    const el = mount({ name: 'X', price: 'abc', stock: '1' });
    expect(el.textContent).toContain('Price unavailable');
  });
  it('does not interpret HTML in the name (XSS)', () => {
    const el = mount({ name: '<img src=x onerror=alert(1)>', price: '1', stock: '1' });
    expect(el.querySelector('img')).toBeNull();
  });
  it('the button has an accessible name', () => {
    const el = mount({ name: 'Coffee', price: '1', stock: '1' });
    expect(el.querySelector('button')?.getAttribute('aria-label')).toBe('Add Coffee to cart');
  });
});
