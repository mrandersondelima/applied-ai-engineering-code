export const answerChecker = (validExcerpts: string[]): import('./reflection.js').Checker => text => {
  const problems: string[] = [];
  if (!validExcerpts.some(t => text.includes(`[${t}]`))) problems.push('Does not cite any valid policy excerpt');
  if (/\b\d{3}-\d{2}-\d{4}\b/.test(text)) problems.push('Contains something that looks like an SSN');
  if (text.split(/\s+/).length > 120) problems.push('More than 120 words');
  if (/\bguarantee[sd]?\b.*\b(deadline|delivery|refund)\b/i.test(text)) problems.push('Promises a deadline or refund without confirmation');
  return { ok: problems.length === 0, problems };
};
