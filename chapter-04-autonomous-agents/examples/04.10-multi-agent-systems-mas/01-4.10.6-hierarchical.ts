class TeamAsAgent extends Agent {
  constructor(name: string, role: string, private llm2: LLM, private members: Agent[]) { super(name, role, llm2); }
  async act(task: string, context = '') { return (await supervise(this.llm2, this.members, `${task}\n${context}`, 4)).response; }
}
// const research = new TeamAsAgent('Research', 'collects and validates data', llm, [web, docs, dataAnalyst]);
// const writing  = new TeamAsAgent('Writing', 'writes and reviews', llm, [writer, reviewer]);
// supervise(llm, [research, writing], goal)
