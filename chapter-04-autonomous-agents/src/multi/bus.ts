// src/multi/bus.ts (in memory, for study; in production use Redis, RabbitMQ, SQS...)
import { EventEmitter } from 'node:events';
export interface Message { id: string; from: string; to: string; type: 'task' | 'result' | 'error'; body: string; correlationId: string; }

export class MessageBus {
  private ee = new EventEmitter();
  send(m: Message) { queueMicrotask(() => this.ee.emit(m.to, m)); }
  listen(name: string, handler: (m: Message) => Promise<void>) {
    this.ee.on(name, m => { handler(m).catch(e => this.send({ id: crypto.randomUUID(), from: name, to: m.from, type: 'error', body: String(e), correlationId: m.correlationId })); });
  }
}
