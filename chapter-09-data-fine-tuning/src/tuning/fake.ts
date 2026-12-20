// src/tuning/fake.ts
import type { TuningConfig, JobState, TuningProvider, JobStatus } from './provider.js';

export class FakeTuning implements TuningProvider {
  readonly name = 'fake';
  uploaded: string[] = []; canceled: string[] = []; private queries = 0;
  /** `script`: sequence of states returned on each query; the last one repeats. */
  constructor(private script: JobState[] = ['queued', 'running', 'succeeded'], private error?: string) {}
  async uploadData(path: string) { this.uploaded.push(path); return `id-${this.uploaded.length}`; }
  async createJob(_c: TuningConfig, _t: string, _v?: string) { return 'job-1'; }
  async status(id: string): Promise<JobStatus> {
    const state = this.script[Math.min(this.queries++, this.script.length - 1)];
    return { id, state, tunedModel: state === 'succeeded' ? 'ft:fake:store-plus:1' : undefined, error: state === 'failed' ? this.error : undefined };
  }
  async cancel(id: string) { this.canceled.push(id); }
}
