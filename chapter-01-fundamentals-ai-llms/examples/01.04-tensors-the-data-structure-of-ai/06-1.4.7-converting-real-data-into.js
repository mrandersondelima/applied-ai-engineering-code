const img = tf.tidy(() =>
  tf.browser.fromPixels(document.getElementById('photo'))
    .resizeBilinear([224, 224])
    .toFloat().div(255)
    .expandDims(0)      // adds the batch dimension: [1,224,224,3]
);

tf.oneHot(tf.tensor1d([0, 2, 1], 'int32'), 3).print();
