// apps/web/src/app/api/types.ts
export interface Citation { n: number; title: string; position: number }
export interface AskResponse {
  answer: string; abstained: boolean; citations: Citation[];
  usage: { inputTokens: number; outputTokens: number }; costUsd: number;
}
export interface DocumentSummary { id: string; title: string }
export interface UsageSummary { questions: number; costUsd: number }
export interface ApiError { type: string; title: string; details?: { field: string; message: string }[] }
