const html = `<html><head><title>x</title><style>.b{color:#ff00ff}</style></head><body><main><h1>Hi</h1><img src="a.png"><input name="zip"><button></button></main></body></html>`;
const r = verifyHTML(html, new Set(['#1a56db', '#111827', '#ffffff']));
// expected: html-lang (error), viewport (warning), img-alt (error), label (error), accessible-name (error), token-color (warning)
console.table(r);
