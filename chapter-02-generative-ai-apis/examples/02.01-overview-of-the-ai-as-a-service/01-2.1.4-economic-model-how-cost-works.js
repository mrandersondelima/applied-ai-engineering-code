const priceInputPerMillion = 0.50;
const priceOutputPerMillion = 1.50;

function cost(tokensInput, tokensOutput) {
  return (tokensInput * priceInputPerMillion + tokensOutput * priceOutputPerMillion) / 1_000_000;
}

// Customer-service chatbot: 1500 tokens of context + question, 300 for the answer
const perConversation = cost(1500, 300);          // US$ 0.0012
const perMonth = perConversation * 100_000;           // 100,000 conversations => US$ 120
console.log(perConversation, perMonth);
