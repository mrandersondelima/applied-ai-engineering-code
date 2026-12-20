const sig = z => 1 / (1 + Math.exp(-z));
const rand = () => Math.random() * 2 - 1;

const H = 3;                                        // hidden neurons
const W1 = Array.from({length: 2}, () => Array.from({length: H}, rand));
const b1 = Array(H).fill(0);
const W2 = Array.from({length: H}, rand);
let b2 = 0;

const X = [[0,0],[0,1],[1,0],[1,1]];
const Y = [0, 1, 1, 0];
const rate = 1.0;

for (let epoch = 0; epoch < 10000; epoch++) {
  for (let n = 0; n < 4; n++) {
    const [x1, x2] = X[n];
    // forward
    const h = Array.from({length: H}, (_, j) => sig(x1*W1[0][j] + x2*W1[1][j] + b1[j]));
    const out = sig(h.reduce((s, hj, j) => s + hj*W2[j], b2));
    // backward (squared error)
    const dOut = (out - Y[n]) * out * (1 - out);
    for (let j = 0; j < H; j++) {
      const dH = dOut * W2[j] * h[j] * (1 - h[j]);
      W2[j] -= rate * dOut * h[j];
      W1[0][j] -= rate * dH * x1;
      W1[1][j] -= rate * dH * x2;
      b1[j] -= rate * dH;
    }
    b2 -= rate * dOut;
  }
}

for (const [x1, x2] of X) {
  const h = Array.from({length: H}, (_, j) => sig(x1*W1[0][j] + x2*W1[1][j] + b1[j]));
  const out = sig(h.reduce((s, hj, j) => s + hj*W2[j], b2));
  console.log(x1, x2, '->', out.toFixed(3));   // ~0, ~1, ~1, ~0
}
