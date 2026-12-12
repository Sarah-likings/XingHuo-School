import { api } from '@/lib/fetcher';
import { buildQuery } from '@/lib/query';
import type { ChatSession, Message, Paginated } from '@/types/api';

/** 与某任务的雇主/接单人开会话（已存在则复用） */
export function createSession(taskId: number): Promise<ChatSession> {
  return api.post<ChatSession>('/chat/sessions', { task_id: taskId });
}

export function listSessions(): Promise<ChatSession[]> {
  return api.get<ChatSession[]>('/chat/sessions');
}

export function listMessages(
  sessionId: number,
  page = 1,
  pageSize = 30,
): Promise<Paginated<Message>> {
  return api.get<Paginated<Message>>(
    `/chat/sessions/${sessionId}/messages${buildQuery({ page, page_size: pageSize })}`,
  );
}

/** 发消息走 REST；对端通过 WebSocket 收到推送。后端入参只有 content。 */
export function sendMessage(sessionId: number, content: string): Promise<Message> {
  return api.post<Message>(`/chat/sessions/${sessionId}/messages`, { content });
}
