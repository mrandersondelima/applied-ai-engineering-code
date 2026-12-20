const data = [[0, 1.1], [1, 2.9], [2, 5.2], [3, 6.8], [4, 9.1]];
let w = 0, b = 0;
const rate = 0.02;

for (let epoch = 0; epoch < 2000; epoch++) {
  let gw = 0, gb = 0;
  for (const [x, y] of data) {
    const error = (w * x + b) - y;   // prediction - actual
    gw += 2 * error * x;             // derivative of error² with respect to w
    gb += 2 * error;                 // derivative of error² with respect to b
  }
  w -= rate * gw / data.length;
  b -= rate * gb / data.length;
}
console.log(w.toFixed(2), b.toFixed(2)); // ≈ 2.00  1.04
