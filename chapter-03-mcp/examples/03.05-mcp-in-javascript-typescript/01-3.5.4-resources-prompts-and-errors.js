async ({ id }) => {
  try {
    const c = await repo.search(id);
    if (!c) return { content: [{ type: 'text', text: `Customer ${id} does not exist.` }], isError: true };
    return { content: [{ type: 'text', text: JSON.stringify(c) }] };
  } catch (e) {
    console.error('failure in search-customer', e);
    return { content: [{ type: 'text', text: 'Internal error while looking up the customer.' }], isError: true };
  }
}
