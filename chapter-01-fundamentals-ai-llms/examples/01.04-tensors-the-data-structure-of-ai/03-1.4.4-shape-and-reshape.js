const t = tf.tensor1d([1, 2, 3, 4, 5, 6]);
t.reshape([2, 3]).print();   // [[1,2,3],[4,5,6]]
t.reshape([3, 2]).print();   // [[1,2],[3,4],[5,6]]
t.reshape([3, -1]).print();  // -1 = computed automatically
