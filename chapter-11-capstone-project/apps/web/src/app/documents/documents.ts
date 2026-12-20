// apps/web/src/app/documents/documents.ts  (uploading a text file)
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { LiveBaseApi, errorMessage } from '../api/livebase-api';
import type { DocumentSummary } from '../api/types';

const MAX_SIZE = 1_000_000; // 1 MB in the MVP; the API accepts up to 2 million characters

@Component({
  selector: 'lb-documents',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="docs-title">
      <h2 id="docs-title">Documents</h2>
      <label for="file">Upload a text file (.txt or .md)</label>
      <input id="file" type="file" accept=".txt,.md,text/plain,text/markdown" (change)="onChoose($event)" />
      @if (status()) { <p role="status">{{ status() }}</p> }
      @if (error()) { <p role="alert" class="error">{{ error() }}</p> }
      <ul>
        @for (d of documents(); track d.id) {
          <li>{{ d.title }} <button type="button" (click)="remove(d)" [attr.aria-label]="'Remove ' + d.title">Remove</button></li>
        } @empty { <li>No documents yet.</li> }
      </ul>
    </section>
  `
})
export class Documents {
  private api = inject(LiveBaseApi);
  readonly documents = signal<DocumentSummary[]>([]);
  readonly status = signal('');
  readonly error = signal<string | null>(null);

  constructor() { this.update(); }

  update() {
    this.api.listDocuments().subscribe({ next: r => this.documents.set(r.documents), error: e => this.error.set(errorMessage(e)) });
  }

  async onChoose(ev: Event) {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.error.set(null);
    if (file.size > MAX_SIZE) { this.error.set('File larger than 1 MB.'); return; }
    const text = await file.text();
    this.status.set('Uploading...');
    this.api.uploadDocument(file.name, text).subscribe({
      next: r => { this.status.set(r.duplicate ? 'This document was already indexed.' : `Indexed in ${r.chunks} chunks.`); this.update(); },
      error: e => { this.status.set(''); this.error.set(errorMessage(e)); }
    });
  }

  remove(d: DocumentSummary) {
    if (!confirm(`Remove "${d.title}"? This action cannot be undone.`)) return;
    this.api.removeDocument(d.id).subscribe({ next: () => this.update(), error: e => this.error.set(errorMessage(e)) });
  }
}
