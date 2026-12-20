import * as tf from '@tensorflow/tfjs';

function attention(Q, K, V) {            // shapes [tokens, d]
  const d = Q.shape[1];
  const scores = tf.matMul(Q, K, false, true).div(Math.sqrt(d)); // [tokens, tokens]
  // causal mask: a token cannot see the future
  const n = Q.shape[0];
  const mask = tf.linalg.bandPart(tf.ones([n, n]), -1, 0);
  const masked = scores.add(mask.sub(1).mul(1e9));
  const weights = tf.softmax(masked);     // each row sums to 1
  return tf.matMul(weights, V);
}
