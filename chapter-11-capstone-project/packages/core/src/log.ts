// packages/core/src/log.ts
export type Level = 'debug' | 'info' | 'warn' | 'error';
const ORDER: Record<Level, number> = { debug: 0, info: 1, warn: 2, error: 3 };

export interface Logger { log(level: Level, msg: string, fields?: Record<string, unknown>): void }

export function createLogger(minimum: Level = 'info', output: (line: string) => void = l => console.log(l)): Logger {
  return {
    log(level, msg, fields = {}) {
      if (ORDER[level] < ORDER[minimum]) return;
      output(JSON.stringify({ t: new Date().toISOString(), level, msg, ...fields }));
    }
  };
}
