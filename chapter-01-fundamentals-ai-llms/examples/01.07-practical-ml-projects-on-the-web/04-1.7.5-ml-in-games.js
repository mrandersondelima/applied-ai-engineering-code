class Brain {
  constructor(weights) {
    // 3 inputs -> 4 hidden -> 1 output
    this.w1 = weights?.w1 ?? Array.from({length: 12}, () => Math.random() * 2 - 1);
    this.w2 = weights?.w2 ?? Array.from({length: 4}, () => Math.random() * 2 - 1);
  }
  decide([height, dist, opening]) {
    const h = [0, 1, 2, 3].map(j => Math.tanh(
      height * this.w1[j] + dist * this.w1[4 + j] + opening * this.w1[8 + j]));
    const output = h.reduce((s, v, j) => s + v * this.w2[j], 0);
    return output > 0;                                  // jump?
  }
  mutate(rate = 0.1) {
    const m = w => w.map(x => Math.random() < rate ? x + (Math.random() - 0.5) : x);
    return new Brain({ w1: m(this.w1), w2: m(this.w2) });
  }
}

// At the end of each generation: sort the birds by score, keep the top 10%
// and fill the population with mutations of them.
