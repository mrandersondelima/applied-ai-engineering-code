// test/logic.test.ts — deterministic logic of chapter 6 (policy, commands, triage, CI log, Slack signature, manifest validation).
// Run: node --import tsx --test test/logic.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { parseLiteral } from '../src/commands.js';
import { decide } from '../src/policy.js';
import { score, prioritize } from '../src/triage.js';
import { summarizeLog } from '../src/ci-failure.js';
import { validSignature } from '../src/slack-signature.js';
import { validateManifest } from '../src/validate.js';
import { classifyPod } from '../src/pod-diagnosis.js';

test('literal command: validates and rejects invalid input', () => {
  assert.deepEqual(parseLiteral('scale api 5 staging'), { action: 'scale', app: 'api', replicas: 5, environment: 'staging' });
  assert.deepEqual(parseLiteral('deploy web v1.2.3 dev'), { action: 'deploy', app: 'web', version: 'v1.2.3', environment: 'dev' });
  assert.equal(parseLiteral('investigate api prod why is it slow').action, 'investigate');
  for (const bad of ['scale api 99 dev', 'scale API 2 dev', 'scale api 2 qa', 'delete everything', 'deploy api v1;rm prod']) assert.throws(() => parseLiteral(bad), `should reject: ${bad}`);
});

test('policy: roles, production window and approvers', () => {
  const businessHours = new Date('2027-03-02T15:00:00Z'), night = new Date('2027-03-02T23:00:00Z');
  const c = (action: any, environment: any, extra: any = {}) => ({ action, app: 'api', environment, version: 'v1', replicas: 2, question: '', ...extra });
  assert.equal(decide('viewer', c('deploy', 'dev'), businessHours).type, 'denied');
  assert.equal(decide('viewer', c('investigate', 'prod'), night).type, 'direct');
  assert.equal(decide('dev', c('deploy', 'prod'), businessHours).type, 'denied');
  assert.deepEqual(decide('dev', c('deploy', 'dev'), businessHours), { type: 'direct' });
  assert.deepEqual(decide('dev', c('deploy', 'staging'), businessHours), { type: 'approval', approvers: ['dev', 'sre'], expiresInMin: 30 });
  assert.deepEqual(decide('sre', c('deploy', 'prod'), businessHours), { type: 'approval', approvers: ['sre'], expiresInMin: 15 });
  assert.equal(decide('sre', c('deploy', 'prod'), night).type, 'denied');
  assert.equal(decide('sre', c('scale', 'prod', { replicas: 0 }), businessHours).type, 'denied');
});

test('triage: deterministic scoring and deduplication', () => {
  const a = { tool: 'trivy', id: 'CVE-1', severity: 'CRITICAL', resource: 'x@1', title: 't', fix: '2.0' } as const;
  const ctx = { name: 's', exposed: true, sensitiveData: true, environment: 'prod' } as const;
  assert.equal(score(a, ctx, new Set(['CVE-1']), new Map([['CVE-1', 0.5]])), 40 + 40 + 15 + 15 + 10 + 5);
  assert.equal(score({ ...a, severity: 'LOW', fix: undefined }, { ...ctx, exposed: false, sensitiveData: false, environment: 'dev' }, new Set(), new Map()), 2 - 15);
  const r = prioritize([{ ...a, id: 'CVE-2', severity: 'LOW' }, a, a], ctx, new Set(), new Map());
  assert.deepEqual(r.map(x => x.a.id), ['CVE-1', 'CVE-2']);
});

test('CI log summary: strips colors, centers on the first error, limits the size', () => {
  const log = [...Array.from({ length: 30 }, (_, i) => `step ${i}`), '\x1b[31mnpm ERR! code E404\x1b[0m', ...Array.from({ length: 100 }, (_, i) => `after ${i}`)].join('\n');
  const r = summarizeLog(log, 2, 10).split('\n');
  assert.equal(r.length, 10); assert.equal(r[2], 'npm ERR! code E404'); assert.ok(!r.join('').includes('\x1b'));
  assert.equal(summarizeLog('a\nb\nc', 2, 2), 'b\nc');                          // no error pattern: the last lines
});

test('Slack signature: documentation reference value, 5-minute window and tampering', () => {
  const secret = '8f742231b10e8888abcd99yyyzzz85a5', ts = '1531420618';
  const body = 'token=xyzz0WbapA4vBCDEFasx0q6G&team_id=T1DC2JH3J&team_domain=testteamnow&channel_id=G8PSS9T3V&channel_name=foobar&user_id=U2CERLKJA&user_name=roadrunner&command=%2Fwebhook-collect&text=&response_url=https%3A%2F%2Fhooks.slack.com%2Fcommands%2FT1DC2JH3J%2F397700885554%2F96rGlfmibIGlgcZRskXaIFfN&trigger_id=398738663015.47445629121.803a0bc887a14d10d2c447fce8b6703c';
  const ref = 'v0=a2114d57b48eac39b9ad189dd8316235a7b4a8d21a10bd27519666489c69b503';
  const now = 1531420618 * 1000 + 60_000;
  assert.equal(validSignature(secret, body, ts, ref, now), true);
  assert.equal(validSignature(secret, body + 'x', ts, ref, now), false);
  assert.equal(validSignature('other', body, ts, ref, now), false);
  assert.equal(validSignature(secret, body, ts, ref, now + 6 * 60_000), false);   // replay outside the window
  assert.equal(validSignature(secret, body, 'abc', ref, now), false);
  const other = 'v0=' + createHmac('sha256', secret).update(`v0:${ts}:${body}`).digest('hex');
  assert.equal(other, ref);
});

test('manifest validation: syntax and local rules (no cluster)', async () => {
  const broken = await validateManifest('a: [1, 2');
  assert.equal(broken[0].ok, false); assert.equal(broken[0].stage, 'syntax');
  const bad = await validateManifest('kind: Pod\nspec:\n  containers:\n  - image: nginx:latest\n    securityContext: { privileged: true }\n');
  assert.deepEqual(bad.map(x => [x.stage, x.ok]), [['syntax', true], ['local-rules', false]]);
  assert.ok(bad[1].detail.includes('privileged'));
});

test('pod diagnosis: typical cases (equivalent to the book\'s "golden" cases)', () => {
  const pod = (status: any) => ({ status });
  const oom = classifyPod(pod({ phase: 'Running', containerStatuses: [{ name: 'app', restartCount: 5, state: { waiting: { reason: 'CrashLoopBackOff' } }, lastState: { terminated: { reason: 'OOMKilled', exitCode: 137 } } }] }));
  assert.ok(oom.some(x => x.cause.includes('OOMKilled')));
  const img = classifyPod(pod({ phase: 'Pending', containerStatuses: [{ name: 'app', image: 'x:9', state: { waiting: { reason: 'ImagePullBackOff', message: 'manifest unknown' } } }] }));
  assert.ok(img.some(x => x.cause === 'Image or tag does not exist'));
  const auth = classifyPod(pod({ containerStatuses: [{ name: 'app', image: 'x', state: { waiting: { reason: 'ErrImagePull', message: 'unauthorized' } } }] }));
  assert.ok(auth[0].cause.includes('authentication'));
  const pend = classifyPod(pod({ phase: 'Pending', conditions: [{ type: 'PodScheduled', status: 'False', reason: 'Unschedulable', message: '0/3 nodes: Insufficient memory' }] }));
  assert.equal(pend[0].cause, 'Not scheduled (Pending)'); assert.ok(pend[0].nextSteps[0].includes('requests'));
  const cfg = classifyPod(pod({ containerStatuses: [{ name: 'app', state: { waiting: { reason: 'CreateContainerConfigError', message: 'secret "db" not found' } } }] }));
  assert.ok(cfg[0].cause.includes('ConfigMap/Secret'));
});
