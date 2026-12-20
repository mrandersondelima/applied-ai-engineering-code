// Simple data split in JavaScript
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const data = shuffle(Array.from({ length: 100 }, (_, i) => i));
const training = data.slice(0, 70);
const validation = data.slice(70, 85);
const test = data.slice(85);
