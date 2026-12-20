export function memoryTools(mem: LongMemory, user: string): Tool<any>[] {
  return [
    { name: 'remember', description: 'Stores a lasting, useful fact about the user or project. Do not store passwords or sensitive data.',
      args: z.object({ fact: z.string().min(5).max(300) }),
      run: async ({ fact }: any) => { const f = await mem.remember(user, fact); return `Stored (${f.id.slice(0, 8)}).`; } },
    { name: 'search-memory', description: 'Searches stored facts relevant to a query.',
      args: z.object({ query: z.string().min(3) }),
      run: async ({ query }: any) => (await mem.search(user, query)).map(f => `- ${f.text}`).join('\n') || 'Nothing relevant.' }
  ];
}
