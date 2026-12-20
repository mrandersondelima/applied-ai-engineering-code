const result = tf.tidy(() => {
  const x = tf.randomNormal([1000, 1000]);
  return x.matMul(x).sum();   // intermediates are freed
});
console.log(tf.memory().numTensors); // watch for leaks
result.dispose();                  // free what you kept
