// src/timeline.ts
export interface Event { when: string; source: 'alert' | 'chat' | 'deploy' | 'action' | 'metric'; text: string }

export function buildTimeline(...sources: Event[][]): Event[] {
  return sources.flat().sort((a, b) => Date.parse(a.when) - Date.parse(b.when));
}

export function incidentMetrics(ev: Event[], impactStart: string, detection: string, mitigation: string, resolution: string) {
  const min = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 60000);
  return { timeToDetect: min(impactStart, detection), timeToMitigate: min(detection, mitigation), totalDuration: min(impactStart, resolution) };   // MTTD, time to mitigate, and duration
}
