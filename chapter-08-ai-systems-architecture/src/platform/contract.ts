// src/platform/contract.ts
import * as z from 'zod/v4';

export const ChatRequest = z.object({
  question: z.string().min(1).max(2000),
  conversationId: z.string().regex(/^[a-z0-9-]{8,64}$/).optional(),
  language: z.enum(['en-US', 'es']).default('en-US')
});
export const ChatResponse = z.object({
  answer: z.string(), sources: z.array(z.string()), origin: z.enum(['cache', 'model', 'human']),
  apiVersion: z.literal('v1'), requestId: z.string()
});
export type ChatRequest = z.infer<typeof ChatRequest>;

export type ErrorCode = 'invalid_request' | 'unauthenticated' | 'forbidden' | 'rate_limited' | 'daily_quota_exceeded' | 'unavailable' | 'internal_error';
export interface ApiError { code: ErrorCode; message: string; retryable: boolean; requestId: string; details?: unknown }
export const HTTP_STATUS: Record<ErrorCode, number> = { invalid_request: 400, unauthenticated: 401, forbidden: 403, rate_limited: 429, daily_quota_exceeded: 429, unavailable: 503, internal_error: 500 };
export const RETRYABLE: Record<ErrorCode, boolean> = { invalid_request: false, unauthenticated: false, forbidden: false, rate_limited: true, daily_quota_exceeded: false, unavailable: true, internal_error: true };

export function validateRequest(body: unknown, requestId: string): { ok: true; request: ChatRequest } | { ok: false; error: ApiError } {
  const p = ChatRequest.safeParse(body);
  if (p.success) return { ok: true, request: p.data };
  return { ok: false, error: { code: 'invalid_request', message: 'Invalid request', retryable: false, requestId, details: p.error.issues.map(i => ({ field: i.path.join('.'), problem: i.message })) } };
}

/** Any internal exception becomes a standardized error; internal details never leak. */
export const toApiError = (e: unknown, requestId: string): ApiError => {
  const code: ErrorCode = e instanceof Error && e.name === 'BudgetError' ? 'daily_quota_exceeded' : e instanceof Error && e.name === 'PolicyError' ? 'forbidden' : 'internal_error';
  return { code, message: code === 'internal_error' ? 'Internal error' : (e as Error).message, retryable: RETRYABLE[code], requestId };
};
