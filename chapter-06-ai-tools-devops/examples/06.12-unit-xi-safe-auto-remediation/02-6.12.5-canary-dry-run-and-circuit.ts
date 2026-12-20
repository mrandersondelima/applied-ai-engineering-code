// example: pod restart playbook with a canary and built-in limits
export const restartOomPod = (k: { restartPod(ns: string, pod: string): Promise<void>; readyReplicas(ns: string, app: string): Promise<number>; restarts(ns: string, pod: string, minutes: number): Promise<number> }): Playbook => ({
  id: 'pod-oomkilled-repeated', alert: 'PodOOMKilledRepeated', level: 1,
  scope: { environments: ['dev', 'staging'], forbiddenNamespaces: ['kube-system', 'payments'] },
  limits: { maxPerHour: 2, maxPerDay: 5 },
  preconditions: ['min_ready_replicas', 'no_open_incident', 'outside_freeze'],
  validationWindowMin: 10,
  async mitigate(ctx) {
    if (!ctx.alert.pod) throw new Error('Alert without a pod');
    await k.restartPod(ctx.alert.namespace, ctx.alert.pod);        // a single pod: minimal blast radius
    return { description: `Restarted pod ${ctx.alert.pod}` };          // a restart has no "undo"
  },
  async validate(ctx) { return (await k.restarts(ctx.alert.namespace, ctx.alert.pod!, 10)) === 0; }
});
