// src/explainability/substitution-test.ts
export interface ObservedChange { text: string; outputs: Record<string, string> }

/** Replaces the {NAME} placeholder (or another one) with each value and measures in what fraction of the text templates the output changes. */
export async function substitutionTest(
  classify: (text: string) => Promise<string>,
  templates: string[], substitutions: string[], placeholder = '{NAME}'
): Promise<{ changeRate: number; examples: ObservedChange[] }> {
  const examples: ObservedChange[] = [];
  for (const t of templates) {
    const outputs = await Promise.all(substitutions.map(s => classify(t.split(placeholder).join(s))));
    if (new Set(outputs).size > 1) examples.push({ text: t, outputs: Object.fromEntries(substitutions.map((s, i) => [s, outputs[i]])) });
  }
  return { changeRate: templates.length ? examples.length / templates.length : 0, examples };
}
