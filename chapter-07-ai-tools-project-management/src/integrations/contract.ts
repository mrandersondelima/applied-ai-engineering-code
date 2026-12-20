// src/integrations/contract.ts
export interface NewTask {
  idempotencyKey: string;                       // e.g.: "minutes-2026-12-16:action-3"
  title: string; description: string;
  owner?: string;                               // identifier IN THE TOOL (e.g.: Jira accountId); mapping lives elsewhere
  dueDate?: string;                             // YYYY-MM-DD
  labels?: string[]; sourceUrl?: string;        // link to the minutes
}
export interface CreatedTask { id: string; url: string; alreadyExisted: boolean }
export interface Board {
  name: string;
  createTask(t: NewTask): Promise<CreatedTask>;
  comment(id: string, text: string): Promise<void>;
  changeStatus(id: string, status: string): Promise<void>;
}
export interface Messenger { send(channel: string, text: string): Promise<void> }
