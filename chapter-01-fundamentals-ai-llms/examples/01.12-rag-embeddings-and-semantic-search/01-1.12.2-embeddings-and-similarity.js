// Naive in-memory semantic search: compares the query with every chunk
function topK(vectorQuery, items, k = 3) {
  return items
    .map(it => ({ ...it, score: cosine(vectorQuery, it.vector) }))  // cosine from section 1.2
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
