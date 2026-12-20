// prompts/summarize.v2.mjs
export const summarize = {
  id: 'summarize', version: 2,
  system: 'You summarize texts for the indicated audience, without inventing information.',
  user: ({ audience, maxWords, text }) => `Audience: ${audience}
Maximum length: ${maxWords} words.
Summarize the text between <text></text>. Use only information from the text.

<text>
${text}
</text>`,
};
