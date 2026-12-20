test('fixes itself after a validate failure and delivers in round 2', async () => {
  const calls: string[] = [];
  let n = 0;
  const exec: Executor = async (cmd, args) => {
    calls.push(`${cmd} ${args[0]}`);
    if (args[0] === 'validate') { n++; return n === 1 ? { ok: false, output: 'Error: Unsupported argument "bucket_name"' } : { ok: true, output: '' }; }
    return { ok: true, output: '' };
  };
  const good = JSON.stringify({ files: { 'main.tf': 'resource "aws_s3_bucket" "b" {}\n' } });
  const llm = new FakeLlm([{ content: good }, { content: good }]);
  const r = await generateModule(llm, exec, 'logs bucket', 3);
  assert.equal(r.ok, true); assert.equal(r.rounds, 2);
});

test('rejects dangerous paths in the generated files', async () => {
  const llm = new FakeLlm([{ content: JSON.stringify({ files: { '../../etc/cron.d/x.tf': 'x' } }) }, { content: '{}' }, { content: '{}' }]);
  const r = await generateModule(llm, async () => ({ ok: true, output: '' }), 'x', 3);
  assert.equal(r.ok, false);
});
