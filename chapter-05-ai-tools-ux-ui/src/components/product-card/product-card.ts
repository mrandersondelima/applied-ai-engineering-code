// src/components/product-card/product-card.ts
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

class ProductCard extends HTMLElement {
  static observedAttributes = ['name', 'price', 'stock'];
  connectedCallback() { this.render(); }
  attributeChangedCallback() { if (this.isConnected) this.render(); }

  private render() {
    const name = this.getAttribute('name') ?? '';
    const price = Number(this.getAttribute('price'));
    const stock = Number(this.getAttribute('stock') ?? 0);
    const priceOk = Number.isFinite(price) && price >= 0;

    const h3 = document.createElement('h3'); h3.textContent = name;
    const p = document.createElement('p'); p.textContent = priceOk ? usd.format(price) : 'Price unavailable';
    const btn = document.createElement('button');
    btn.type = 'button'; btn.textContent = 'Add';
    btn.setAttribute('aria-label', `Add ${name} to cart`);
    btn.disabled = !(stock > 0) || !priceOk;
    btn.addEventListener('click', () =>
      this.dispatchEvent(new CustomEvent('add', { detail: { name, price }, bubbles: true })));

    const article = document.createElement('article');
    article.append(h3, p);
    if (!(stock > 0)) { const s = document.createElement('p'); s.textContent = 'Out of stock'; article.append(s); }
    article.append(btn);
    this.replaceChildren(article);        // no innerHTML: safe against XSS
  }
}
customElements.define('product-card', ProductCard);
