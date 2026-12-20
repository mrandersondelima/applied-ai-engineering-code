const [loss, acc] = model.evaluate(xVal, yVal);
console.log('validation accuracy:', (await acc.data())[0]);

// Inference for new customers
function predictPurchase(age, time) {
  return tf.tidy(() => {
    const input = norm(tf.tensor2d([[age, time]]));
    return model.predict(input).dataSync()[0];
  });
}
console.log(predictPurchase(35, 8));   // high, ~0.95
console.log(predictPurchase(35, 2));   // low, ~0.03
console.log(predictPurchase(65, 9));   // low
