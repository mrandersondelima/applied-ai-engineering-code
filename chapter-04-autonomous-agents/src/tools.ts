// src/tools.ts
import * as z from 'zod/v4';
import type { ToolSpec, ToolCall } from './llm.js';

export interface Tool<T extends z.ZodType = z.ZodType> {
  name: string; description: string; args: T;
  run: (a: z.infer<T>) => Promise<string>;
}

export class Toolbox {
  private map = new Map<string, Tool<any>>();
  private raw = new Map<string, { name: string; description: string; schema: Record<string, unknown>; run: (a: any) => Promise<string> }>();
  registerRaw(t: { name: string; description: string; schema: Record<string, unknown>; run: (a: any) => Promise<string> }) { this.raw.set(t.name, t); return this; }
  register<T extends z.ZodType>(t: Tool<T>) { this.map.set(t.name, t); return this; }

  specs(): ToolSpec[] {
    return [
      ...[...this.map.values()].map(t => ({
        name: t.name, description: t.description,
        schema: z.toJSONSchema(t.args) as Record<string, unknown>
      })),
      ...[...this.raw.values()].map(t => ({ name: t.name, description: t.description, schema: t.schema }))
    ];
  }

  async run(c: ToolCall): Promise<{ text: string; error: boolean }> {
    const rawTool = this.raw.get(c.name);
    if (rawTool) {
      try { return { text: await rawTool.run(c.args), error: false }; }
      catch (e) { return { text: `Failure in ${c.name}: ${(e as Error).message}`, error: true }; }
    }
    const t = this.map.get(c.name);
    if (!t) return { text: `Unknown tool: ${c.name}. Available: ${[...this.map.keys()].join(', ')}`, error: true };
    const v = t.args.safeParse(c.args);
    if (!v.success) return { text: `Invalid arguments for ${c.name}: ${v.error.message}`, error: true };
    try { return { text: await t.run(v.data), error: false }; }
    catch (e) { return { text: `Failure in ${c.name}: ${(e as Error).message}`, error: true }; }
  }
}
