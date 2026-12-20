// Pseudocode of the generation loop
let tokens = tokenize(prompt);
while (tokens.length < limit) {
  const probs = model(tokens);          // distribution of the next token
  const next = sample(probs);       // choose one
  if (next === END) break;
  tokens.push(next);
}
