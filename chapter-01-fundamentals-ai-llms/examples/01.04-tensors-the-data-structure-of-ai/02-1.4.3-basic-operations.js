const a = tf.tensor1d([1, 2, 3]);
const b = tf.tensor1d([4, 5, 6]);

a.add(b).print();        // [5, 7, 9]
a.mul(b).print();        // [4, 10, 18]  (element by element)
a.dot(b).print();        // 32           (dot product)
a.mul(2).print();        // [2, 4, 6]
a.sum().print();         // 6
a.mean().print();        // 2

const A = tf.tensor2d([[1, 2], [3, 4]]);
const B = tf.tensor2d([[5, 6], [7, 8]]);
tf.matMul(A, B).print(); // [[19, 22], [43, 50]]
A.transpose().print();   // [[1, 3], [2, 4]]
