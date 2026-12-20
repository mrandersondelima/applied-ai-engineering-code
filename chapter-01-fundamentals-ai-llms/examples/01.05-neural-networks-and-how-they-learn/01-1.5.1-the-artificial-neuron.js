const sigmoid = z => 1 / (1 + Math.exp(-z));

function neuron(inputs, weights, bias) {
  const z = inputs.reduce((s, x, i) => s + x * weights[i], bias);
  return sigmoid(z);
}

// Neuron that implements the AND logic gate, with hand-picked weights
const AND = (a, b) => neuron([a, b], [10, 10], -15) > 0.5 ? 1 : 0;
console.log(AND(0,0), AND(0,1), AND(1,0), AND(1,1)); // 0 0 0 1
