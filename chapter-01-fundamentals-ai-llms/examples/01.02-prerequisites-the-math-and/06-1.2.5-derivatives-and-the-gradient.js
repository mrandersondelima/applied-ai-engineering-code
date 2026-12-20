const derivative = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);
derivative(x => x * x, 3); // ~6
