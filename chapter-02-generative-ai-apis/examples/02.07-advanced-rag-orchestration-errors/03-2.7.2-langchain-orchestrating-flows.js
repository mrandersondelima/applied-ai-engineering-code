import { ChatOpenAI } from '@langchain/openai';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';

const model = new ChatOpenAI({ model: 'gpt-6-luna', temperature: 0 });

const prompt = ChatPromptTemplate.fromMessages([
  ['system', 'You translate into {language}, keeping a {tone} tone.'],
  ['human', '{text}'],
]);

const chain = prompt.pipe(model).pipe(new StringOutputParser());

console.log(await chain.invoke({ language: 'Portuguese', tone: 'formal', text: 'I need the report by Friday.' }));

// streaming and batch with the same chain
for await (const part of await chain.stream({ language: 'Spanish', tone: 'casual', text: 'Good morning!' }))
  process.stdout.write(part);
const results = await chain.batch([{ language: 'French', tone: 'formal', text: 'Thank you.' }, { language: 'German', tone: 'formal', text: 'Thank you.' }]);
