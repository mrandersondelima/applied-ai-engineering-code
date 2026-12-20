export class ChangeBreaker {
  private failures = 0; private openUntil = 0;
  constructor(private limit = 2, private pauseMs = 15 * 60_000) {}
  allowed(now = Date.now()) { return now >= this.openUntil; }
  success() { this.failures = 0; }
  failure(now = Date.now()) { if (++this.failures >= this.limit) this.openUntil = now + this.pauseMs; }
}
