function matmul(A, B) {
  const m = A.length, n = B.length, p = B[0].length;
  const C = Array.from({ length: m }, () => Array(p).fill(0));
  for (let i = 0; i < m; i++)
    for (let j = 0; j < p; j++)
      for (let k = 0; k < n; k++)
        C[i][j] += A[i][k] * B[k][j];
  return C;
}

matmul([[1, 2], [3, 4]], [[5, 6], [7, 8]]);
// [[19, 22], [43, 50]]
