// integrated usage
const lessons = await mem.search(user, goal, 3);
const system = REACT_PROMPT + (lessons.length ? `\n\nLessons from previous tasks (use critically, they may not apply):\n${lessons.map(l => '- ' + l.text).join('\n')}` : '');
const r = await runAgent(llm, tools, goal, { system });
await recordEpisode(llm, mem, user, goal, JSON.stringify(r.history.slice(-6)), r.reason === 'done');
