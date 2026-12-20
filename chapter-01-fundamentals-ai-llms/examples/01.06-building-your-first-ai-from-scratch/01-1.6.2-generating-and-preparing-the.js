import * as tf from '@tensorflow/tfjs';

// Hidden rule (which the model must discover): buys if time > 5 min and age between 25 and 55
function generateData(n) {
  const X = [], y = [];
  for (let i = 0; i < n; i++) {
    const age = 18 + Math.random() * 52;       // 18..70
    const time = Math.random() * 12;            // 0..12 min
    const purchase = time > 5 && age >= 25 && age <= 55 ? 1 : 0;
    // 5% noise in the labels, as in the real world
    X.push([age, time]);
    y.push(Math.random() < 0.05 ? 1 - purchase : purchase);
  }
  return { X, y };
}

const { X, y } = generateData(2000);

// Split training (80%) and validation (20%)
const cutoff = Math.floor(X.length * 0.8);

// Normalization: use the mean and standard deviation of the TRAINING set (never the validation set)
const xTrainingRaw = tf.tensor2d(X.slice(0, cutoff));
const average = xTrainingRaw.mean(0);
const deviation = xTrainingRaw.sub(average).square().mean(0).sqrt();
const norm = t => t.sub(average).div(deviation);

const xTraining = norm(xTrainingRaw);
const yTraining = tf.tensor2d(y.slice(0, cutoff), [cutoff, 1]);
const xVal = norm(tf.tensor2d(X.slice(cutoff)));
const yVal = tf.tensor2d(y.slice(cutoff), [X.length - cutoff, 1]);
