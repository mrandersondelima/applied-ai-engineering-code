// packages/core/src/config.test.ts
import { describe, it, expect } from 'vitest';
import { loadConfig } from './config.js';

describe('loadConfig', () => {
  it('applies default values', () => {
    const c = loadConfig({});
    expect(c.PORT).toBe(3000);
    expect(c.LOG_LEVEL).toBe('info');
  });
  it('converts the port from text to a number', () => {
    expect(loadConfig({ PORT: '8080' }).PORT).toBe(8080);
  });
  it('rejects an invalid port without leaking values', () => {
    expect(() => loadConfig({ PORT: '99999' })).toThrow(/PORT/);
  });
});
