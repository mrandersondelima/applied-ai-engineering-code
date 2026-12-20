// src/fundamentals/gradient.ts
export function train(data: { x: number; y: number }[], rate: number, steps: number, w0 = 0) {
  let w = w0; const history: { step: number; w: number; loss: number }[] = [];
  for (let p = 0; p <= steps; p++) {
    const loss = data.reduce((s, d) => s + (w * d.x - d.y) ** 2, 0) / data.length;
    history.push({ step: p, w, loss });
    const grad = data.reduce((s, d) => s + 2 * (w * d.x - d.y) * d.x, 0) / data.length;
    w -= rate * grad;
  }
  return history;
}
// console.table(train([{ x: 1, y: 2 }, { x: 2, y: 4 }], 0.1, 5));
// Expected: w = 0, 1, 1.5, 1.75, ...; loss = 10, 2.5, 0.625, ...
