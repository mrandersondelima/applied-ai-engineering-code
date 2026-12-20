import 'dotenv/config';
import OpenAI from 'openai';

const openai = new OpenAI();

// 1. Real tools (your code)
const implementations = {
  query_weather: async ({ city }) => {
    const geo = await (await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`)).json();
    const { latitude, longitude } = geo.results[0];
    const weather = await (await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m`)).json();
    return { city, temperature_c: weather.current.temperature_2m };
  },
  compute: async ({ expression }) => {
    if (!/^[0-9+\-*/().\s]+$/.test(expression)) return { error: 'invalid expression' };
    return { result: Function(`"use strict"; return (${expression})`)() };
  },
};

const schemas = [
  { type: 'function', function: { name: 'query_weather', description: 'Current temperature of a city',
    parameters: { type: 'object', properties: { city: { type: 'string' } }, required: ['city'] } } },
  { type: 'function', function: { name: 'compute', description: 'Evaluates an arithmetic expression',
    parameters: { type: 'object', properties: { expression: { type: 'string' } }, required: ['expression'] } } },
];

// 2. The agent loop
async function agent(goal, maxSteps = 8) {            // the limit prevents infinite loops
  const messages = [
    { role: 'system', content: 'You are an assistant that uses tools when necessary. Be concise.' },
    { role: 'user', content: goal },
  ];

  for (let step = 1; step <= maxSteps; step++) {
    const r = await openai.chat.completions.create({
      model: 'gpt-6-luna', messages: messages, tools: schemas,
    });
    const msg = r.choices[0].message;
    messages.push(msg);

    if (!msg.tool_calls?.length) return msg.content;           // done

    for (const call of msg.tool_calls) {
      const args = JSON.parse(call.function.arguments);
      console.log(`step ${step}: ${call.function.name}`, args);
      let result;
      try { result = await implementations[call.function.name](args); }
      catch (e) { result = { error: String(e) }; }          // the error goes back to the model
      messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) });
    }
  }
  return 'Stopped: step limit reached.';
}

console.log(await agent('What is the temperature in Lisbon right now, in Fahrenheit?'));
