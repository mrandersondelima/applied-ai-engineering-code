// skeleton with Bolt (check the documentation of the installed version: @slack/bolt)
import bolt from '@slack/bolt';
const app = new bolt.App({ token: process.env.SLACK_BOT_TOKEN, signingSecret: process.env.SLACK_SIGNING_SECRET });

app.command('/ops', async ({ command, ack, respond }) => {
  await ack();                                                   // answers within 3 s
  try {
    const role = await roleOf(command.user_id);                  // lookup in your IdP/role table
    const cmd = parseLiteral(command.text);
    const d = decide(role, cmd);
    if (d.type === 'denied') { await audit.record({ event: 'denied', by: command.user_id, reason: d.reason }); return void respond({ response_type: 'ephemeral', text: `⛔ ${d.reason}` }); }
    if (d.type === 'direct') return void respond(await investigate(cmd));
    const plan = await makePlan(cmd, command.user_id, cluster);
    await approvals.open(plan, d.approvers, d.expiresInMin);
    await respond({ response_type: 'in_channel', blocks: approvalBlocks(plan) });
  } catch (e) { await respond({ response_type: 'ephemeral', text: `Error: ${(e as Error).message}` }); }
});

app.action('approve', async ({ action, body, ack, respond }) => {
  await ack();
  try { const output = await approvals.approve((action as any).value, body.user.id, await roleOf(body.user.id)); await respond(`✅ Executed: ${output}`); }
  catch (e) { await respond({ response_type: 'ephemeral', text: `⛔ ${(e as Error).message}` }); }
});
