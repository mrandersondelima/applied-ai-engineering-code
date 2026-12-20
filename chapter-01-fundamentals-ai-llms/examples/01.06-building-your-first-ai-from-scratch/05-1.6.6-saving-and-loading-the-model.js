await model.save('localstorage://my-model');      // or 'downloads://my-model'
const loaded = await tf.loadLayersModel('localstorage://my-model');
