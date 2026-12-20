function rrf(lists, k = 60) {              // lists: arrays of ids sorted by relevance
  const score = new Map();
  for (const list of lists)
    list.forEach((id, pos) => score.set(id, (score.get(id) ?? 0) + 1 / (k + pos + 1)));
  return [...score.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
rrf([[3, 1, 7], [1, 9, 3]]);   // [1, 3, 9, 7]: 1 and 3 rank well in both
