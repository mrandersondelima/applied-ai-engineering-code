export const agentOf = (name: string, description: string, f: (s: Readonly<State>) => Promise<Partial<State> & { _next?: string; _end?: boolean }> | (Partial<State> & { _next?: string; _end?: boolean })): Agent =>
  ({ name, description, run: async (s) => f(s) });
