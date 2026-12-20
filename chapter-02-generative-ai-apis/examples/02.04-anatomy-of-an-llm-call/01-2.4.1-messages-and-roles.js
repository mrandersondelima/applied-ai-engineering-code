const history = [{ role: 'system', content: 'You are a JavaScript tutor.' }];

async function chat(textUser) {
  history.push({ role: 'user', content: textUser });
  const r = await openai.chat.completions.create({ model: MODEL, messages: history });
  const response = r.choices[0].message;
  history.push(response);                 // stores the answer in the history
  return response.content;
}

await chat('What is a closure?');
await chat('Give a simpler example.');  // "simpler" only makes sense because of the history
