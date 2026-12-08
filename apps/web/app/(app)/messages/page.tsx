import Link from 'next/link';

import { PageHeader } from '@/components/business/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { Time } from '@/components/ui/Time';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/fetcher';
import { requireSessionUser } from '@/lib/session';
import { serverListSessions } from '@/features/chat/api.server';
import type { ChatSession } from '@/types/api';

export const metadata = { title: '消息' };
export const dynamic = 'force-dynamic';

export default async function MessagesPage() {
  const user = await requireSessionUser('/messages');

  let sessions: ChatSession[] = [];
  let failure: string | null = null;
  try {
    sessions = await serverListSessions();
  } catch (error) {
    failure = errorMessage(error);
  }

  const unreadOf = (session: ChatSession) =>
    session.employer_id === user.id ? session.unread_employer : session.unread_taker;
  const counterpartOf = (session: ChatSession) =>
    session.employer_id === user.id
      ? (session.taker_nickname ?? '接单人')
      : (session.employer_nickname ?? '雇主');

  const totalUnread = sessions.reduce((sum, session) => sum + unreadOf(session), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="消息"
        description={
          totalUnread > 0
            ? `有 ${totalUnread} 条未读消息，及时回复能提高成交率。`
            : '与雇主/接单人的一对一沟通，聊天记录平台留存。'
        }
      />

      {failure ? (
        <ErrorState title="会话加载失败" message={failure} />
      ) : sessions.length === 0 ? (
        <EmptyState
          title="还没有会话"
          description="在任务详情页点「和接单人聊聊」或「先聊聊」即可发起会话。"
          action={
            <Link href="/tasks" className="text-sm font-medium text-brand-600 underline">
              去任务大厅
            </Link>
          }
        />
      ) : (
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-card bg-white shadow-card ring-1 ring-ink-100">
          {sessions.map((session) => {
            const unread = unreadOf(session);
            return (
              <li key={session.id}>
                <Link
                  href={`/messages/${session.id}`}
                  className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-ink-50"
                >
                  <span
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-600"
                    aria-hidden
                  >
                    {counterpartOf(session).slice(0, 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-ink-900">
                        {counterpartOf(session)}
                      </p>
                      {unread > 0 ? (
                        <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-500 px-1.5 text-[11px] font-semibold text-white">
                          {unread > 99 ? '99+' : unread}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-ink-400">
                      {session.task_title ?? `任务 #${session.task_id}`}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={cn('text-[11px]', unread > 0 ? 'text-brand-600' : 'text-ink-400')}>
                      {session.last_msg_at ? (
                        <Time value={session.last_msg_at} mode="relative" />
                      ) : (
                        '暂无消息'
                      )}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
