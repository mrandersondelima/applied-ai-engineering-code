const history = await model.fit(xTraining, yTraining, {
  epochs: 60,
  batchSize: 32,
  validationData: [xVal, yVal],
  shuffle: true,
  callbacks: {
    onEpochEnd: (ep, logs) => {
      if (ep % 10 === 0)
        console.log(`epoch ${ep}: loss=${logs.loss.toFixed(3)} ` +
          `val_loss=${logs.val_loss.toFixed(3)} ` +
          `val_acc=${(logs.val_acc ?? logs.val_accuracy).toFixed(3)}`);
    },
  },
});
