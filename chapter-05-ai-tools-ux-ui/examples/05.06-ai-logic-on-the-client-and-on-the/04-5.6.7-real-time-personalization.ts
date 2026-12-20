// session recommendation: mean of the vectors of the items viewed
const mean = (vs: number[][]) => vs[0].map((_, i) => vs.reduce((s, v) => s + v[i], 0) / vs.length);
async function recommend(index: SemanticIndex<{ id: string; text: string }>, viewed: string[], k = 5) {
  // ... get the vectors of the viewed items and use `mean` as the query; exclude those already viewed
}
