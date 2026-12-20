let x = 10;
const rate = 0.1;           // step size (learning rate)
for (let i = 0; i < 50; i++) {
  const grad = 2 * x;       // derivative of x^2
  x = x - rate * grad;      // move against the gradient
}
console.log(x); // ~0.00001, the minimum of x^2
