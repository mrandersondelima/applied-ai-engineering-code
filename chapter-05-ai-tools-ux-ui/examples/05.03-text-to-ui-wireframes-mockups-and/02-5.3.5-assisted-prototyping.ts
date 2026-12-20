// minimal prototype: hash routing in plain HTML
const screens: Record<string, string> = {
  '#/': '<h1>Store</h1><a href="#/cart">Cart</a>',
  '#/cart': '<h1>Cart</h1><a href="#/payment">Pay</a>',
  '#/payment': '<h1>Payment</h1><button id="ok">Confirm</button>'
};
const render = () => { document.querySelector('main')!.innerHTML = screens[location.hash || '#/'] ?? '<h1>Not found</h1>'; };
addEventListener('hashchange', render); render();
