function citationsValid(response, nChunks) {
  const used = [...response.matchAll(/\[(\d+)\]/g)].map(m => Number(m[1]));
  return used.length > 0 && used.every(n => n >= 1 && n <= nChunks);
}
