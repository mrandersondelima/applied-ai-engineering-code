const reg = tf.sequential();
reg.add(tf.layers.dense({ inputShape: [1], units: 8, activation: 'relu' }));
reg.add(tf.layers.dense({ units: 1 }));
reg.compile({ optimizer: tf.train.adam(0.05), loss: 'meanSquaredError' });

const xs = tf.tensor2d(Array.from({length: 50}, (_, i) => [i / 10]));
const ys = tf.tensor2d(Array.from({length: 50}, (_, i) => [2 * (i / 10) + 1]));
await reg.fit(xs, ys, { epochs: 200, verbose: 0 });
reg.predict(tf.tensor2d([[3]])).print();   // ~7
