export interface Board {
  goal: string;
  facts: Array<{ text: string; source: string; by: string }>;   // who recorded it and where it came from
  decisions: string[];
  artifacts: Record<string, string>;
}
