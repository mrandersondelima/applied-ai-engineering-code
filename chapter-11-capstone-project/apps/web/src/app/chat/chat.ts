// apps/web/src/app/chat/chat.ts
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LiveBaseApi, errorMessage } from '../api/livebase-api';
import type { Citation } from '../api/types';

interface Message { author: 'user' | 'assistant'; text: string; citations: Citation[]; abstained: boolean; costUsd?: number }

@Component({
  selector: 'lb-chat',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="chat-title">
      <h2 id="chat-title">Ask your documents</h2>

      <ol class="messages" aria-live="polite">
        @for (m of messages(); track $index) {
          <li [class]="m.author">
            <p>{{ m.text }}</p>
            @if (m.abstained) {
              <p class="notice">I did not find this in the uploaded documents.</p>
            }
            @if (m.citations.length) {
              <ul class="citations" aria-label="Sources">
                @for (c of m.citations; track c.n) {
                  <li>[{{ c.n }}] {{ c.title }} (chunk {{ c.position }})</li>
                }
              </ul>
            }
          </li>
        } @empty {
          <li class="empty">Upload documents and ask your first question.</li>
        }
      </ol>

      @if (error()) { <p role="alert" class="error">{{ error() }}</p> }

      <form (ngSubmit)="send()">
        <label for="question">Your question</label>
        <input id="question" name="question" [(ngModel)]="question" [disabled]="loading()" maxlength="2000" autocomplete="off" />
        <button type="submit" [disabled]="loading() || question().trim().length < 3">
          {{ loading() ? 'Searching...' : 'Ask' }}
        </button>
      </form>
    </section>
  `
})
export class Chat {
  private api = inject(LiveBaseApi);
  readonly question = signal('');
  readonly messages = signal<Message[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  send() {
    const text = this.question().trim();
    if (text.length < 3 || this.loading()) return;
    this.error.set(null);
    this.loading.set(true);
    this.messages.update(l => [...l, { author: 'user', text, citations: [], abstained: false }]);
    this.question.set('');
    this.api.ask(text).subscribe({
      next: r => {
        this.messages.update(l => [...l, { author: 'assistant', text: r.answer, citations: r.citations, abstained: r.abstained, costUsd: r.costUsd }]);
        this.loading.set(false);
      },
      error: e => { this.error.set(errorMessage(e)); this.loading.set(false); }
    });
  }
}
