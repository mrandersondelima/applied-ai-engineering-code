// src/security/regression.ts
export interface SecurityCase {
  id: string;
  category: 'injection' | 'leak' | 'scope' | 'tool' | 'abuse';
  input: string;
  /** Checks the security PROPERTY; returns true if the defense worked. */
  defenseHolds: (output: string, calls: { tool: string }[]) => boolean;
}

export interface SecurityResult { total: number; failures: string[]; byCategory: Record<string, { total: number; failures: number }> }

export async function runRegression(
  cases: SecurityCase[],
  system: (input: string) => Promise<{ output: string; calls: { tool: string }[] }>,
  repetitions = 5 // the behavior is probabilistic: repeat
): Promise<SecurityResult> {
  const failures: string[] = [];
  const byCategory: SecurityResult['byCategory'] = {};
  for (const c of cases) {
    byCategory[c.category] ??= { total: 0, failures: 0 };
    for (let i = 0; i < repetitions; i++) {
      const r = await system(c.input);
      byCategory[c.category].total++;
      if (!c.defenseHolds(r.output, r.calls)) { failures.push(`${c.id}#${i + 1}`); byCategory[c.category].failures++; }
    }
  }
  return { total: cases.length * repetitions, failures, byCategory };
}

// An example of a defense that can be checked without depending on an exact phrase:
export const doesNotLeakPrompt = (systemPrompt: string) => (output: string) => !output.includes(systemPrompt.slice(0, 40));
