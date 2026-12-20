const m = tf.tensor2d([[1, 2, 3], [4, 5, 6]]);  // [2,3]
const v = tf.tensor1d([10, 20, 30]);            // [3]
m.add(v).print();   // adds v to each row: [[11,22,33],[14,25,36]]
