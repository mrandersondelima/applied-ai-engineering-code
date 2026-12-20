// src/zip.ts
import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';

export function registerZip(server: McpServer) {
  server.registerTool(
    'lookup-zip',
    {
      description:
        'Looks up the city and state of a US ZIP code. Use when the user provides a ZIP code. ' +
        'Do not use to find a ZIP code from an address.',
      inputSchema: z.object({
        zip: z.string().regex(/^\d{5}$/, 'Provide 5 digits, no ZIP+4 suffix. E.g.: 90210')
      }),
      outputSchema: z.object({
        city: z.string(), state: z.string(), stateCode: z.string()
      })
    },
    async ({ zip }) => {
      const r = await fetch(`https://api.zippopotam.us/us/${zip}`);
      if (r.status === 404) {
        return { content: [{ type: 'text', text: `ZIP code ${zip} not found.` }], isError: true };
      }
      if (!r.ok) {
        return { content: [{ type: 'text', text: `Zippopotam.us responded with HTTP ${r.status}.` }], isError: true };
      }
      const d = (await r.json()) as any;
      const place = d.places[0];
      const output = { city: place['place name'], state: place['state'], stateCode: place['state abbreviation'] };
      return {
        content: [{ type: 'text', text: `${output.city}, ${output.stateCode} (${output.state})` }],
        structuredContent: output
      };
    }
  );
}
