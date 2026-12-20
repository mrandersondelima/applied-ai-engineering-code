export class CircuitBreaker {
  private failures = 0; private openUntil = 0;
  constructor(private limit = 5, private pauseMs = 60_000) {}
  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (Date.now() < this.openUntil) throw new Error('Service temporarily unavailable (circuit open).');
    try { const r = await fn(); this.failures = 0; return r; }
    catch (e) { if (++this.failures >= this.limit) { this.openUntil = Date.now() + this.pauseMs; this.failures = 0; } throw e; }
  }
}
