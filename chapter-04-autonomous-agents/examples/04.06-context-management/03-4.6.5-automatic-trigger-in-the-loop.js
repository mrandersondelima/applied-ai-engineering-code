// inside the agent loop, before calling the LLM
let ctx = truncateResults(msgs);
if (tokensMsgs(ctx) > SOFT_LIMIT) ctx = await stitch(llm, ctx);
const r = await llm.chat(ctx, tools.specs());
