async ({ accountId }, ctx) => {
  const who = ctx.http?.authInfo;
  if (!who) return { content: [{ type: 'text', text: 'Not authenticated.' }], isError: true };
  if (!(await permissions.canViewAccount(who.clientId, accountId))) {
    return { content: [{ type: 'text', text: 'You do not have permission for this account.' }], isError: true };
  }
  // ...continues
}
