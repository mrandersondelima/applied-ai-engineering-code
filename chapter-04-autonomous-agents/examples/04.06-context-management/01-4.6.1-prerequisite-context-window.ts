export const estimateTokens = (text: string) => Math.ceil(text.length / 4);   // approx. for English/Portuguese text
export const tokensMsgs = (m: Msg[]) => m.reduce((s, x) => s + estimateTokens(x.content) + 4, 0);
