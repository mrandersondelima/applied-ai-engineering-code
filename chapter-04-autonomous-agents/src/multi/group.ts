// src/multi/group.ts
import type { LLM } from '../llm.js';
import type { Agent } from './agent.js';
export async function groupChat(llm: LLM, participants: Agent[], topic: string, maxTurns = 8) {
  const room: string[] = [`[topic] ${topic}`];
  let speakers = 0;
  for (let t = 0; t < maxTurns; t++) {
    const a = participants[t % participants.length];                    // simple moderator: round robin
    const utterance = await a.act('Contribute ONE new idea, in up to 3 sentences, without repeating what has already been said. If you agree with everything and nothing is missing, answer exactly READY.', room.join('\n'));
    room.push(`[${a.name}] ${utterance}`);
    speakers = utterance.trim() === 'READY' ? speakers + 1 : 0;
    if (speakers >= participants.length) break;                           // everyone said READY: consensus
  }
  return room;
}
