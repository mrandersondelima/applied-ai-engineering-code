// apps/web/src/app/api/livebase-api.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import type { DocumentSummary, ApiError, AskResponse, UsageSummary } from './types';

/** A readable message for any HTTP error. */
export function errorMessage(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    const body = e.error as Partial<ApiError> | null;
    if (e.status === 429) return body?.type === 'plan_limit' ? "The plan's monthly question limit has been reached." : 'Too many requests. Try again in a moment.';
    if (e.status === 401) return 'Invalid session. Please sign in again.';
    if (e.status === 400 && body?.details?.length) return body.details.map(d => `${d.field}: ${d.message}`).join('; ');
    if (e.status === 0) return 'No connection to the server.';
    return body?.title ?? 'Unexpected error.';
  }
  return 'Unexpected error.';
}

@Injectable({ providedIn: 'root' })
export class LiveBaseApi {
  private http = inject(HttpClient);
  private base = '/api/v1';

  ask(question: string, k = 5): Observable<AskResponse> {
    return this.http.post<AskResponse>(`${this.base}/ask`, { question, k });
  }
  listDocuments(): Observable<{ documents: DocumentSummary[] }> {
    return this.http.get<{ documents: DocumentSummary[] }>(`${this.base}/documents`);
  }
  uploadDocument(title: string, text: string) {
    return this.http.post<{ id: string; chunks: number; duplicate: boolean }>(`${this.base}/documents`, { title, text });
  }
  removeDocument(id: string) { return this.http.delete<void>(`${this.base}/documents/${id}`); }
  usage(): Observable<UsageSummary> { return this.http.get<UsageSummary>(`${this.base}/usage`); }
}
