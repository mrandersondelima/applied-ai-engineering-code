import { McpServer, ResourceTemplate } from '@modelcontextprotocol/server';

server.registerResource(
  'refund-policy',
  'docs://policies/refund',
  { title: 'Refund policy', description: 'Current text of the policy', mimeType: 'text/markdown' },
  async uri => ({ contents: [{ uri: uri.href, text: '# Refunds\n7-day window...' }] })
);

server.registerResource(
  'customer-profile',
  new ResourceTemplate('customers://{id}/profile', { list: undefined }),
  { title: 'Customer profile', mimeType: 'application/json' },
  async (uri, { id }) => ({
    contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify({ id }) }]
  })
);
