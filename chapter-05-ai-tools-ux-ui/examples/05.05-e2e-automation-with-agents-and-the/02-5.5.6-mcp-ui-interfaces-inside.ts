import { createUIResource } from '@mcp-ui/server';

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

server.registerTool('show_products', {
  description: 'Shows the available products in an interactive list.', inputSchema: {}
}, async () => {
  const items = store.listProducts(true);
  const html = `<ul style="font-family:system-ui">${items.map(p =>
    `<li>${escapeHtml(p.name)} — $${p.price.toFixed(2)} <button data-id="${escapeHtml(p.id)}">Add</button></li>`).join('')}</ul>
    <script>document.addEventListener('click', e => { const id = e.target.dataset?.id; if (!id) return;
      parent.postMessage({ type: 'tool', payload: { toolName: 'add_to_cart', params: { productId: id, qty: 1 } } }, '*'); });</script>`;
  const ui = await createUIResource({ uri: 'ui://store/products', content: { type: 'rawHtml', htmlString: html }, encoding: 'text' });
  return { content: [ui] };
});
