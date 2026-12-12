import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

import { PageHeader } from '@/components/business/PageHeader';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/Feedback';
import { ChatPanel } from '@/features/chat/ChatPanel';
import { serverListMessages, serverListSessions } from '@/features/chat/api.server';
import { ApiError, errorMessage } from '@/lib/fetcher';
import { requireSessionUser } from '@/lib/session';
import type { ChatSession, Message } from '@/types/api';

export const metadata = { title: '会话' };
export const dynamic = 'force-dynamic';

export default async function ChatPage({ params }: { params: { sessionId: string } }) {
  const user = await requireSessionUser('/messages');
  const sessionId = Number(params.sessionId);
  if (!Number.isInteger(sessionId) || sessionId <= 0) notFound();

  let session: ChatSession | null = null;
  let messages: Message[] = [];
  let failure: string | null = null;
  try {
    const sessions = await serverListSessions();
    session = sessions.find((item) => item.id === sessionId) ?? null;
    if (!session) {
      throw new ApiError({ code: 'NOT_FOUND', message: '会话不存在或无权访问', status: 404 });
    }
    const page = await serverListMessages(sessionId, 1, 50);
    messages = [...page.items].reverse();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect('/login?next=/messages');
    failure = errorMessage(error);
  }

  if (failure || !session) {
    return (
      <div className="space-y-4">
        <PageHeader title="会话" backHref="/messages" backLabel="返回消息列表" />
        <ErrorState title="打不开这个会话" message={failure ?? '会话不存在'} />
        <Link href="/messages">
          <Button variant="secondary">返回消息列表</Button>
        </Link>
      </div>
    );
  }

  const counterpartName =
    session.employer_id === user.id
      ? (session.taker_nickname ?? '接单人')
      : (session.employer_nickname ?? '雇主');

  return (
    <div className="space-y-4">
      <PageHeader
        title="会话"
        backHref="/messages"
        backLabel="返回消息列表"
        description={
          session.task_title ? `关联任务：${session.task_title}` : `关联任务 #${session.task_id}`
        }
        actions={
          <Link href={`/tasks/${session.task_id}`}>
            <Button variant="secondary" size="sm">
              查看任务
            </Button>
          </Link>
        }
      />
      <ChatPanel
        sessionId={session.id}
        currentUserId={user.id}
        initialMessages={messages}
        counterpartName={counterpartName}
        taskTitle={session.task_title}
        taskId={session.task_id}
      />
    </div>
  );
}
