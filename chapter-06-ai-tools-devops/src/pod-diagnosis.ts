// src/pod-diagnosis.ts
export interface Hypothesis { cause: string; confidence: 'high' | 'medium' | 'low'; evidence: string[]; nextSteps: string[] }

const STATES = (s: any) => ({ waiting: s?.waiting, terminated: s?.terminated });

export function classifyPod(pod: any): Hypothesis[] {
  const h: Hypothesis[] = [];
  const phase = pod.status?.phase as string | undefined;

  // Pending: scheduling
  if (phase === 'Pending') {
    const c = (pod.status?.conditions ?? []).find((x: any) => x.type === 'PodScheduled' && x.status === 'False');
    if (c) h.push({
      cause: 'Not scheduled (Pending)', confidence: 'high',
      evidence: [`PodScheduled=False: ${c.reason}: ${c.message}`],
      nextSteps: /Insufficient/.test(c.message) ? ['Compare the pod requests with the free capacity of the nodes', 'Check the node autoscaler']
        : /taint/.test(c.message) ? ['Check the tolerations and the taints of the nodes']
        : /PersistentVolumeClaim/.test(c.message) ? ['Check the PVC and the StorageClass'] : ['Read the pod Events']
    });
  }

  for (const cs of pod.status?.containerStatuses ?? []) {
    const current = STATES(cs.state), last = STATES(cs.lastState), name = cs.name;
    const reason = current.waiting?.reason as string | undefined;

    if (reason === 'ImagePullBackOff' || reason === 'ErrImagePull') {
      const msg = current.waiting?.message ?? '';
      h.push({
        cause: /unauthorized|denied|authentication/i.test(msg) ? 'Registry authentication failure (imagePullSecret)'
             : /not found|manifest unknown/i.test(msg) ? 'Image or tag does not exist' : 'Could not pull the image',
        confidence: msg ? 'high' : 'medium',
        evidence: [`container ${name}: ${reason}: ${msg}`, `image: ${cs.image}`],
        nextSteps: ['Check the tag in the registry', 'Check the imagePullSecrets of the pod/serviceaccount']
      });
    }

    if (reason === 'CreateContainerConfigError') {
      h.push({ cause: 'ConfigMap/Secret or key missing', confidence: 'high',
        evidence: [`container ${name}: ${current.waiting?.message}`], nextSteps: ['List the configmaps/secrets of the namespace', 'Check names and keys'] });
    }

    const term = last.terminated ?? current.terminated;
    if (reason === 'CrashLoopBackOff' || (cs.restartCount ?? 0) >= 3) {
      if (term?.reason === 'OOMKilled' || term?.exitCode === 137 && term?.reason === 'OOMKilled') {
        h.push({ cause: 'Memory above the limit (OOMKilled)', confidence: 'high',
          evidence: [`container ${name}: lastState.terminated.reason=OOMKilled, exitCode=${term.exitCode}`, `restarts=${cs.restartCount}`],
          nextSteps: ['Compare memory usage (p95/p99) with limits.memory', 'Investigate a leak or a spike (batch, cache)'] });
      } else if (term?.exitCode === 137) {
        h.push({ cause: 'Process killed by SIGKILL (probably a liveness probe or node pressure)', confidence: 'medium',
          evidence: [`container ${name}: exitCode=137 without OOMKilled`], nextSteps: ['Read the Events for "Liveness probe failed"', 'Check memory pressure on the node'] });
      } else if (term?.exitCode === 127 || term?.exitCode === 126) {
        h.push({ cause: 'Command not found or not executable', confidence: 'high',
          evidence: [`container ${name}: exitCode=${term.exitCode}`], nextSteps: ['Check command/args and the ENTRYPOINT of the image'] });
      } else if (typeof term?.exitCode === 'number' && term.exitCode !== 0) {
        h.push({ cause: `Application exited with an error (exitCode ${term.exitCode})`, confidence: 'medium',
          evidence: [`container ${name}: exitCode=${term.exitCode}, reason=${term.reason ?? '-'}`], nextSteps: ['Read the logs of the previous container (--previous)', 'Look for missing variables/secrets and dependencies that are down'] });
      } else {
        h.push({ cause: 'Frequent restarts', confidence: 'low',
          evidence: [`container ${name}: restarts=${cs.restartCount}`], nextSteps: ['Read the logs and Events'] });
      }
    }
  }

  if (phase === 'Evicted' || pod.status?.reason === 'Evicted')
    h.push({ cause: 'Pod evicted by the node', confidence: 'high', evidence: [`status.reason=Evicted: ${pod.status?.message}`], nextSteps: ['Check disk/memory pressure on the node', 'Review the requests'] });
  return h;
}
