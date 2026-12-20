// packages/cli/src/main.ts
import { parseArgs } from 'node:util';
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import {
  FileStore, FakeEmbedding, FakeModel, ingest, answer, evaluate, loadConfig,
  CompatibleModel, CompatibleEmbedding, type GoldenCase
} from '@livebase/core';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { tenant: { type: 'string', default: 'demo' }, title: { type: 'string' }, db: { type: 'string', default: '.livebase.json' }, k: { type: 'string', default: '5' } }
});
const [command, target] = positionals;

const cfg = loadConfig();
const real = Boolean(cfg.MODEL_API_KEY && process.env.MODEL_BASE_URL);
const embedder = real
  ? new CompatibleEmbedding({ baseUrl: process.env.MODEL_BASE_URL!, apiKey: cfg.MODEL_API_KEY!, model: cfg.EMBEDDING_MODEL }, Number(process.env.EMBEDDING_DIM ?? 768))
  : new FakeEmbedding();
const model = real
  ? new CompatibleModel({ baseUrl: process.env.MODEL_BASE_URL!, apiKey: cfg.MODEL_API_KEY!, model: cfg.MODEL_NAME })
  : new FakeModel(u => `According to the document [1]. (demo mode, simulated answer)`);
if (!real) console.error('Warning: no MODEL_API_KEY/MODEL_BASE_URL; using fake models.');

const store = new FileStore(values.db!);
await store.load();
const prices = { inputPerMillion: 0.5, outputPerMillion: 2 }; // fictional; read from configuration

switch (command) {
  case 'ingest': {
    if (!target) throw new Error('Usage: ingest <file> [--tenant t] [--title t]');
    const text = await readFile(target, 'utf8');
    const r = await ingest({ store, embedder }, { tenantId: values.tenant!, title: values.title ?? basename(target), text });
    await store.save();
    console.log(r.duplicate ? 'Document already indexed (skipped).' : `Indexed: ${r.chunks} chunks.`);
    break;
  }
  case 'ask': {
    if (!target) throw new Error('Usage: ask "question" [--tenant t]');
    const r = await answer({ store, embedder, model, prices }, values.tenant!, target, { k: Number(values.k) });
    console.log(r.text);
    for (const c of r.citations) console.log(`  [${c.n}] ${c.title} (chunk ${c.position})`);
    console.error(`tokens: ${r.usage.inputTokens}/${r.usage.outputTokens}  cost: ${r.costUsd.toFixed(6)} USD  latency: ${Math.round(r.latencyMs)} ms`);
    break;
  }
  case 'docs': {
    for (const d of await store.listDocuments(values.tenant!)) console.log(`${d.id}  ${d.title}`);
    break;
  }
  case 'remove': {
    if (!target) throw new Error('Usage: remove <document-id>');
    console.log(`${await store.removeDocument(values.tenant!, target)} chunks removed.`);
    await store.save();
    break;
  }
  case 'eval': {
    if (!target) throw new Error('Usage: eval <cases.json>');
    const cases = JSON.parse(await readFile(target, 'utf8')) as GoldenCase[];
    const report = await evaluate(cases, async question => {
      const result = await answer({ store, embedder, model, prices }, values.tenant!, question);
      return { retrievedTitles: result.citations.map(c => c.title), answer: result };
    });
    console.log(JSON.stringify(report, null, 2));
    break;
  }
  default:
    console.error('Commands: ingest | ask | docs | remove | eval');
    process.exitCode = 1;
}
