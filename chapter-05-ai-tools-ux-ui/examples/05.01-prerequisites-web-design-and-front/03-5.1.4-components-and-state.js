// A component in plain JS, as a Web Component
class ProductCard extends HTMLElement {
  static observedAttributes = ['name', 'price'];
  attributeChangedCallback() { this.render(); }
  connectedCallback() { this.render(); }
  render() {
    const price = Number(this.getAttribute('price') ?? 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    this.innerHTML = `<article><h3>${this.getAttribute('name') ?? ''}</h3><p>${price}</p></article>`;
  }
}
customElements.define('product-card', ProductCard);
// usage: <product-card name="Coffee" price="12.5"></product-card>
