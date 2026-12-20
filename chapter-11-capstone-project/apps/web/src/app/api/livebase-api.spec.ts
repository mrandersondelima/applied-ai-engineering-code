// apps/web/src/app/api/livebase-api.spec.ts
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LiveBaseApi, errorMessage } from './livebase-api';
import { HttpErrorResponse } from '@angular/common/http';

describe('LiveBaseApi', () => {
  let api: LiveBaseApi; let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(LiveBaseApi); http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify()); // fails if an unexpected request is left over

  it('sends the question by POST to /api/v1/ask', () => {
    api.ask('How many vacation days?', 3).subscribe();
    const req = http.expectOne('/api/v1/ask');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ question: 'How many vacation days?', k: 3 });
    req.flush({ answer: 'ok', abstained: false, citations: [], usage: { inputTokens: 1, outputTokens: 1 }, costUsd: 0 });
  });

  it('translates errors into readable messages', () => {
    const e429 = new HttpErrorResponse({ status: 429, error: { type: 'plan_limit' } });
    expect(errorMessage(e429)).toContain('monthly question limit');
    expect(errorMessage(new HttpErrorResponse({ status: 401 }))).toContain('Invalid session');
    expect(errorMessage(new HttpErrorResponse({ status: 0 }))).toContain('No connection');
    expect(errorMessage(new Error('internal secret'))).toBe('Unexpected error.');
  });
});
