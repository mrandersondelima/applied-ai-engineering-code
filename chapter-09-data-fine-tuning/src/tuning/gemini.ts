// src/tuning/gemini.ts
import { AdapterSize, GoogleGenAI } from '@google/genai';
import type { TuningConfig, JobState, TuningProvider, JobStatus } from './provider.js';

const STATES: Record<string, JobState> = {
  JOB_STATE_QUEUED: 'queued', JOB_STATE_PENDING: 'queued', JOB_STATE_RUNNING: 'running', JOB_STATE_CANCELLING: 'running',
  JOB_STATE_SUCCEEDED: 'succeeded', JOB_STATE_FAILED: 'failed', JOB_STATE_CANCELLED: 'canceled'
};
const ADAPTER = { 1: AdapterSize.ADAPTER_SIZE_ONE, 2: AdapterSize.ADAPTER_SIZE_TWO, 4: AdapterSize.ADAPTER_SIZE_FOUR, 8: AdapterSize.ADAPTER_SIZE_EIGHT } as const;

export function createVertexClient(project: string, region = 'us-central1') {
  return new GoogleGenAI({ vertexai: true, project, location: region, httpOptions: { apiVersion: 'v1beta1' } });
}

export class GeminiTuning implements TuningProvider {
  readonly name = 'gemini-vertex';
  /** `uploadToGcs` copies the local file to a bucket and returns the gs:// URI (for example, with @google-cloud/storage or gsutil). */
  constructor(private ai: GoogleGenAI, private uploadToGcs: (localPath: string) => Promise<string>) {}

  uploadData(path: string) { return this.uploadToGcs(path); }

  async createJob(c: TuningConfig, trainUri: string, validationUri?: string) {
    const job = await this.ai.tunings.tune({
      baseModel: c.baseModel,                                // for example, 'gemini-3.5-flash' (check the current list)
      trainingDataset: { gcsUri: trainUri },
      config: {
        tunedModelDisplayName: c.suffix, epochCount: c.epochs, learningRateMultiplier: c.rateMultiplier,
        adapterSize: ADAPTER[c.adapterSize ?? 4], validationDataset: validationUri ? { gcsUri: validationUri } : undefined
      }
    });
    return job.name as string;
  }

  async status(jobId: string): Promise<JobStatus> {
    const j = await this.ai.tunings.get({ name: jobId });
    return { id: jobId, state: STATES[String(j.state)] ?? 'running', tunedModel: j.tunedModel?.endpoint ?? j.tunedModel?.model ?? undefined, error: j.error?.message };
  }

  async cancel(jobId: string) { await this.ai.tunings.cancel({ name: jobId }); }
}

export async function useGeminiModel(ai: GoogleGenAI, endpoint: string, system: string, text: string) {
  const r = await ai.models.generateContent({ model: endpoint, contents: [{ role: 'user', parts: [{ text }] }], config: { systemInstruction: system, temperature: 0 } });
  return { content: r.text ?? '', tokensIn: r.usageMetadata?.promptTokenCount ?? 0, tokensOut: r.usageMetadata?.candidatesTokenCount ?? 0 };
}
