// in Toolbox (src/tools.ts), add:
private raw = new Map<string, { name: string; description: string; schema: Record<string, unknown>; run: (a: any) => Promise<string> }>();
registerRaw(t: { name: string; description: string; schema: Record<string, unknown>; run: (a: any) => Promise<string> }) { this.raw.set(t.name, t); return this; }
// specs(): also include [...this.raw.values()].map(t => ({ name: t.name, description: t.description, schema: t.schema }))
// run(): if `this.raw.has(c.name)`, call t.run(c.args) inside the same try/catch
