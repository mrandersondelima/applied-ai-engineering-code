// src/verifyUi.ts   (npm i jsdom && npm i -D @types/jsdom)
import { JSDOM } from 'jsdom';

export interface Finding { rule: string; severity: 'error' | 'warning'; detail: string }

export function verifyHTML(html: string, allowedTokens: Set<string>): Finding[] {
  const doc = new JSDOM(html).window.document;
  const a: Finding[] = [];
  const add = (rule: string, severity: Finding['severity'], detail: string) => a.push({ rule, severity, detail });

  if (!doc.documentElement.getAttribute('lang')) add('html-lang', 'error', '<html> without a lang attribute');
  if (!doc.title.trim()) add('title', 'error', 'page without <title>');
  if (!doc.querySelector('meta[name=viewport]')) add('viewport', 'warning', 'no meta viewport (responsiveness)');
  if (doc.querySelectorAll('main').length !== 1) add('main', 'warning', 'expected exactly 1 <main>');
  if (doc.querySelectorAll('h1').length !== 1) add('h1', 'warning', 'expected exactly 1 <h1>');

  doc.querySelectorAll('img').forEach(i => { if (!i.hasAttribute('alt')) add('img-alt', 'error', `img without alt: ${i.getAttribute('src')}`); });

  doc.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]), select, textarea').forEach(el => {
    const id = el.getAttribute('id');
    const labeled = (id && doc.querySelector(`label[for="${id}"]`)) || el.closest('label') || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
    if (!labeled) add('label', 'error', `field without a label: <${el.tagName.toLowerCase()} name="${el.getAttribute('name') ?? ''}">`);
  });

  doc.querySelectorAll('button, a[href]').forEach(el => {
    if (!el.textContent?.trim() && !el.getAttribute('aria-label')) add('accessible-name', 'error', `${el.tagName.toLowerCase()} without text or aria-label`);
  });

  doc.querySelectorAll('div[onclick], span[onclick]').forEach(() => add('semantics', 'warning', 'non-semantic element with onclick: prefer <button>'));

  // literal colors outside the tokens
  const css = [...doc.querySelectorAll('style')].map(s => s.textContent ?? '').join('\n');
  const literals = new Set(css.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []);
  literals.forEach(c => { if (!allowedTokens.has(c.toLowerCase())) add('token-color', 'warning', `color ${c} outside the tokens`); });
  return a;
}
