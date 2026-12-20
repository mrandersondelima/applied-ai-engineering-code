const cnn = tf.sequential();
cnn.add(tf.layers.conv2d({ inputShape: [28, 28, 1], filters: 16, kernelSize: 3, activation: 'relu' }));
cnn.add(tf.layers.maxPooling2d({ poolSize: 2 }));
cnn.add(tf.layers.conv2d({ filters: 32, kernelSize: 3, activation: 'relu' }));
cnn.add(tf.layers.maxPooling2d({ poolSize: 2 }));
cnn.add(tf.layers.flatten());
cnn.add(tf.layers.dropout({ rate: 0.25 }));
cnn.add(tf.layers.dense({ units: 10, activation: 'softmax' }));
cnn.compile({ optimizer: 'adam', loss: 'categoricalCrossentropy', metrics: ['accuracy'] });
