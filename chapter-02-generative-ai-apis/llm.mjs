// llm.mjs — single interface: generate({ system, prompt, temperature, maxTokens }) -> { text, usage }
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';

const providers = {
  openai: {
    client: new OpenAI(),
    async generate({ model, system, prompt, temperature = 0.2, maxTokens = 800 }) {
      const r = await this.client.chat.completions.create({
        model: model, temperature: temperature, max_tokens: maxTokens,
        messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
      });
      return { text: r.choices[0].message.content,
               usage: { input: r.usage.prompt_tokens, output: r.usage.completion_tokens } };
    },
  },
  anthropic: {
    client: new Anthropic(),
    async generate({ model, system, prompt, temperature = 0.2, maxTokens = 800 }) {
      const r = await this.client.messages.create({
        model: model, temperature: temperature, max_tokens: maxTokens, system,
        messages: [{ role: 'user', content: prompt }],
      });
      return { text: r.content.filter(b => b.type === 'text').map(b => b.text).join(''),
               usage: { input: r.usage.input_tokens, output: r.usage.output_tokens } };
    },
  },
};

export const generate = (provider, args) => providers[provider].generate(args);
