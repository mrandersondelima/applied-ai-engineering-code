// src/tuning/provider.ts
export interface TuningConfig {
  baseModel: string; suffix: string; epochs?: number; rateMultiplier?: number; batchSize?: number; seed?: number; adapterSize?: 1 | 2 | 4 | 8;
}
export type JobState = 'validating' | 'queued' | 'running' | 'succeeded' | 'failed' | 'canceled';
export interface JobStatus { id: string; state: JobState; tunedModel?: string; error?: string }

export interface TuningProvider {
  readonly name: string;
  /** Uploads the file and returns an identifier used when creating the job (a file id or a storage URI). */
  uploadData(localPath: string): Promise<string>;
  createJob(c: TuningConfig, trainId: string, validationId?: string): Promise<string>;
  status(jobId: string): Promise<JobStatus>;
  cancel(jobId: string): Promise<void>;
  events?(jobId: string): Promise<string[]>;
}

export class TuningError extends Error {
  constructor(message: string, readonly status?: JobStatus) { super(message); this.name = 'TuningError'; }
}

export interface RunOptions {
  intervalMs?: number; limitMs?: number;
  sleep?: (ms: number) => Promise<void>; now?: () => number;       // injectable for tests
  onChange?: (s: JobStatus) => void;
}

/** Uploads the data, creates the job, and follows it to the end. Throws TuningError if it fails, is canceled, or times out (in which case it cancels the job). */
export async function runTuning(p: TuningProvider, c: TuningConfig, files: { train: string; validation?: string }, o: RunOptions = {}): Promise<JobStatus> {
  const sleep = o.sleep ?? (ms => new Promise<void>(r => setTimeout(r, ms)));
  const now = o.now ?? Date.now;
  const trainId = await p.uploadData(files.train);
  const validationId = files.validation ? await p.uploadData(files.validation) : undefined;
  const jobId = await p.createJob(c, trainId, validationId);
  const start = now(); let last: JobState | undefined;
  for (;;) {
    const s = await p.status(jobId);
    if (s.state !== last) { last = s.state; o.onChange?.(s); }
    if (s.state === 'succeeded') return s;
    if (s.state === 'failed' || s.state === 'canceled') throw new TuningError(`Job ${jobId} ended as ${s.state}: ${s.error ?? 'no details'}`, s);
    if (now() - start > (o.limitMs ?? 6 * 3_600_000)) { await p.cancel(jobId); throw new TuningError(`Timeout exceeded; job ${jobId} canceled`, s); }
    await sleep(o.intervalMs ?? 30_000);
  }
}
