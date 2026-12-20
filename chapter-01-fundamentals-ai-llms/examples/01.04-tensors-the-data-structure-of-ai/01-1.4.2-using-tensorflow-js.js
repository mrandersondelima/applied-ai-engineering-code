import * as tf from '@tensorflow/tfjs';

const escalate = tf.scalar(5);
const vector = tf.tensor1d([1, 2, 3]);
const matrix = tf.tensor2d([[1, 2], [3, 4]]);
const tensor3d = tf.zeros([2, 3, 4]);

console.log(matrix.shape);   // [2, 2]
console.log(matrix.dtype);   // 'float32'
console.log(tensor3d.rank);  // 3
matrix.print();
