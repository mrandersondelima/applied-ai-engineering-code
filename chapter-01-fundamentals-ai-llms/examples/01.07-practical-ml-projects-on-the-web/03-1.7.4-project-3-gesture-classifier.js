const net = await mobilenet.load();
const knn = knnClassifier.create();

function add(label) {
  const emb = net.infer(video, true);   // true = returns the embedding
  knn.addExample(emb, label);
}

async function classify() {
  if (knn.getNumClasses() > 0) {
    const emb = net.infer(video, true);
    const r = await knn.predictClass(emb);
    console.log(r.label, r.confidences);
    emb.dispose();
  }
  requestAnimationFrame(classify);
}
