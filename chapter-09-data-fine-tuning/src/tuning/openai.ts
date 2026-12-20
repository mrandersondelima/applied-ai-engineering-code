// src/tuning/openai.ts
import OpenAI from 'openai';
import { createReadStream } from 'node:fs';
import type { TuningConfig, JobState, TuningProvider, JobStatus } from './provider.js';

const STATES: Record<string, JobState> = {
  validating_files: 'validating', queued: 'queued', running: 'running', succeeded: 'succeeded', failed: 'failed', cancelled: 'canceled'
};

export class OpenAITuning implements TuningProvider {
  readonly name = 'openai';
  constructor(private client: OpenAI = new OpenAI()) {}      // reads OPENAI_API_KEY from the environment

  async uploadData(path: string) {
    const f = await this.client.files.create({ file: createReadStream(path), purpose: 'fine-tune' });
    return f.id;
  }

  async createJob(c: TuningConfig, trainId: string, validationId?: string) {
    const job = await this.client.fineTuning.jobs.create({
      model: c.baseModel,                                  // for example, 'gpt-6-luna' (check the current list)
      training_file: trainId, validation_file: validationId, suffix: c.suffix, seed: c.seed,
      method: { type: 'supervised', supervised: { hyperparameters: {
        n_epochs: c.epochs ?? 'auto', batch_size: c.batchSize ?? 'auto', learning_rate_multiplier: c.rateMultiplier ?? 'auto'
      } } }
    });
    return job.id;
  }

  async status(jobId: string): Promise<JobStatus> {
    const j = await this.client.fineTuning.jobs.retrieve(jobId);
    return { id: j.id, state: STATES[j.status] ?? 'running', tunedModel: j.fine_tuned_model ?? undefined, error: j.error?.message };
  }

  async cancel(jobId: string) { await this.client.fineTuning.jobs.cancel(jobId); }

  async events(jobId: string) {
    const page = await this.client.fineTuning.jobs.listEvents(jobId, { limit: 20 });
    return page.data.map(e => `${new Date(e.created_at * 1000).toISOString()} ${e.message}`);
  }
}

/** Using the tuned model: the SAME system prompt as in training, temperature 0 for extraction. */
export async function useOpenAIModel(client: OpenAI, tunedModel: string, system: string, text: string) {
  const r = await client.chat.completions.create({ model: tunedModel, temperature: 0, messages: [{ role: 'system', content: system }, { role: 'user', content: text }] });
  return { content: r.choices[0]?.message.content ?? '', tokensIn: r.usage?.prompt_tokens ?? 0, tokensOut: r.usage?.completion_tokens ?? 0 };
}
