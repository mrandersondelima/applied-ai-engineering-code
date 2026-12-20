const chooseModel = task =>
  task.complexity === 'high' ? 'anthropic/claude-sonnet-5.5' : 'openai/gpt-6-luna';
