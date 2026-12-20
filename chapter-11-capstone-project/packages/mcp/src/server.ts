// packages/mcp/src/server.ts
import { McpServer } from '@modelcontextprotocol/server';
import { liveBaseTools, type ToolDeps } from '@livebase/core';

/** Read the tenant from the authenticated context; without it, refuse. */
function tenantFrom(ctx: any): string {
  const t = ctx?.http?.authInfo?.extra?.tenantId;
  if (typeof t !== 'string' || !t) throw new Error('Not authenticated');
  return t;
}

export function createMcpServer(deps: ToolDeps) {
  const server = new McpServer({ name: 'livebase', version: '0.2.0' });
  for (const f of liveBaseTools(deps)) {
    server.registerTool(
      f.name,
      {
        description: f.description,
        inputSchema: f.input as any,
        annotations: { readOnlyHint: f.readOnly, destructiveHint: false, openWorldHint: false }
      },
      async (args: unknown, ctx: unknown) => {
        try {
          const output = await f.execute(tenantFrom(ctx), args as never);
          return { content: [{ type: 'text' as const, text: JSON.stringify(output) }] };
        } catch (e) {
          // An error that is useful to the model, without leaking internal details
          return { isError: true, content: [{ type: 'text' as const, text: `Failure: ${(e as Error).message}` }] };
        }
      }
    );
  }
  return server;
}
