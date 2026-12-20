export const mask = (s: string) => s
  .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN]')
  .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[EMAIL]')
  .replace(/(Bearer\s+)[\w.-]+/gi, '$1[TOKEN]');
