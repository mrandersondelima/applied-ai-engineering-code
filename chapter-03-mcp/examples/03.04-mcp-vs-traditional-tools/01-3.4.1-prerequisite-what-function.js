// Traditional tool: defined and executed inside your app
const tools = [{
  name: 'search_customer',
  description: 'Finds a customer by email',
  input_schema: { type: 'object', properties: { email: { type: 'string' } }, required: ['email'] }
}];
// ... you send `tools` to the provider, receive the intent, and run searchCustomer() in your process.
