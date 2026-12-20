class Breaker {
  constructor(limit = 5, pauseMs = 30_000) { Object.assign(this, { limit, pauseMs, failures: 0, openUntil: 0 }); }
  async call(fn) {
    if (Date.now() < this.openUntil) throw new Error('circuit breaker open');
    try { const r = await fn(); this.failures = 0; return r; }
    catch (e) { if (++this.failures >= this.limit) this.openUntil = Date.now() + this.pauseMs; throw e; }
  }
}
