/** 私聊相关的服务端取数（RSC 用；浏览器侧请用 `features/chat/api.ts`）。 */
import { serverApi } from '@/lib/server-api';
import type { ChatSession, Message, Paginated } from '@/types/api';

export function serverListSessions(): Promise<ChatSession[]> {
  return serverApi.get<ChatSession[]>('/chat/sessions', { revalidate: 0 });
}

export function serverListMessages(
  sessionId: number,
  page = 1,
  pageSize = 30,
): Promise<Paginated<Message>> {
  return serverApi.get<Paginated<Message>>(
    `/chat/sessions/${sessionId}/messages?page=${page}&page_size=${pageSize}`,
    { revalidate: 0 },
  );
}
