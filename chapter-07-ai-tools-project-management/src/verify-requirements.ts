// src/verify-requirements.ts
import type { ExtractionT, StoryT } from './requirements.js';

const VAGUE = /\b(fast|quick|easy|user-friendly|intuitive|flexible|robust|modern|better|adequate|appropriate|when possible|etc\.?|and so on|among others|sufficient|some|several|various)\b/i;
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

export interface Finding { story: string; type: 'quote-missing' | 'no-quote' | 'vague-word' | 'too-large' | 'duplicate' | 'weak-criterion'; detail: string }

export function verifyRequirements(ex: ExtractionT, source: string): Finding[] {
  const out: Finding[] = []; const f = norm(source); const seen = new Map<string, string>();
  for (const ep of ex.epics) for (const h of ep.stories as StoryT[]) {
    const t = h.title;
    if (h.sourceQuote) { if (!f.includes(norm(h.sourceQuote))) out.push({ story: t, type: 'quote-missing', detail: `The quote does not appear in the source: "${h.sourceQuote.slice(0, 80)}"` }); }
    else out.push({ story: t, type: 'no-quote', detail: 'No quote: treat it as an assumption and validate with the requester' });

    const text = [h.want, h.so, ...h.criteria.flatMap(c => [...c.given, ...c.when, ...c.then])].join(' ');
    const vague = text.match(VAGUE); if (vague) out.push({ story: t, type: 'vague-word', detail: `Vague term: "${vague[0]}"` });

    if (h.criteria.length > 6) out.push({ story: t, type: 'too-large', detail: `${h.criteria.length} scenarios: consider splitting` });
    for (const c of h.criteria) if (!/\d|"[^"]+"|\b(status|message|e-?mail|error|block|display|show)/i.test(c.then.join(' '))) out.push({ story: t, type: 'weak-criterion', detail: `Scenario "${c.title}": the expected result does not look observable` });

    const k = norm(h.want); if (seen.has(k)) out.push({ story: t, type: 'duplicate', detail: `Same "want" as "${seen.get(k)}"` }); else seen.set(k, t);
  }
  return out;
}
