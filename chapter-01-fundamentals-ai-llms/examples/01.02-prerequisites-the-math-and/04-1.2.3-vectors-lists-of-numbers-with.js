const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cosine = (a, b) => dot(a, b) / (norm(a) * norm(b));

cosine([1, 0], [1, 0]);   // 1
cosine([1, 0], [0, 1]);   // 0
cosine([1, 1], [2, 2]);   // 1 (same direction, different lengths)
