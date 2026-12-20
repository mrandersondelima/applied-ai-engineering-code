// inside the handler of 'full-diagnosis' in it-mcp
const helpdesk = await mcpClient('helpdesk', ctx);     // reuses the user's identity
const inv = await mcpClient('inventory', ctx);
const t: any = await helpdesk.callTool({ name: 'list-tickets', arguments: {} });
const eq: any = await inv.callTool({ name: 'search-equipment', arguments: { assetTag } });
return { content: [{ type: 'text', text: `${t.content[0].text}\n---\n${eq.content[0].text}` }] };
