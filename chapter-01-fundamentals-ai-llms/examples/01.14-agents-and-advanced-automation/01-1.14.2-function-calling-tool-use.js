const tools = [{
  type: 'function',
  function: {
    name: 'query_weather',
    description: 'Returns the current temperature of a city',
    parameters: {
      type: 'object',
      properties: { city: { type: 'string', description: 'E.g.: Lisbon' } },
      required: ['city'],
    },
  },
}];
