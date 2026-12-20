// src/agents/tools.ts
import * as z from 'zod/v4';

export interface Tool<A = unknown, R = unknown> {
  name: string; description: string; schema: z.ZodType<A>;
  effect: 'reading' | 'writing';                         // risk classification
  run: (args: A, ctx: ToolContext) => Promise<R>;
}
export interface ToolContext { user: string; permissions: Set<string> }

export class Toolbox {
  private m = new Map<string, Tool<any, any>>();
  register<A, R>(f: Tool<A, R>) { if (this.m.has(f.name)) throw new Error(`Duplicate: ${f.name}`); this.m.set(f.name, f); return this; }
  describe() { return [...this.m.values()].map(f => `- ${f.name}(${JSON.stringify(z.toJSONSchema(f.schema).properties ?? {})}): ${f.description} [${f.effect}]`).join('\n'); }
  async call(name: string, rawArgs: unknown, ctx: ToolContext): Promise<{ ok: boolean; result?: unknown; error?: string }> {
    const f = this.m.get(name); if (!f) return { ok: false, error: `Nonexistent tool: ${name}` };
    const p = f.schema.safeParse(rawArgs); if (!p.success) return { ok: false, error: `Invalid arguments: ${p.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ')}` };
    if (f.effect === 'writing' && !ctx.permissions.has(`write:${f.name}`)) return { ok: false, error: `No permission for ${f.name}` };   // authorization in the code, not in the prompt
    try { return { ok: true, result: await f.run(p.data, ctx) }; } catch (e) { return { ok: false, error: (e as Error).message.slice(0, 300) }; }
  }
}
