import { notFound } from 'next/navigation';

import { PageHeader } from '@/components/business/PageHeader';
import { CreditBadge, TaskStatusBadge } from '@/components/business/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ErrorState, PermissionState } from '@/components/ui/Feedback';
import { Money } from '@/components/ui/Money';
import { Time } from '@/components/ui/Time';
import { TaskActions } from '@/features/task/TaskActions';
import { TASK_CATEGORY } from '@/lib/constants';
import { ApiError, errorMessage } from '@/lib/fetcher';
import { getSessionUser } from '@/lib/session';
import { serverApi } from '@/lib/server-api';
import type { TaskDetail } from '@/types/api';

export const metadata = { title: '任务详情' };
export const dynamic = 'force-dynamic';

/** 未登录时的兜底（layout 已拦截，这里防御 param 非法等场景） */
function PermissionFallback() {
  return <PermissionState message="请登录后再查看任务详情" />;
}
export default async function TaskDetailPage({ params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return <PermissionFallback />;

  const taskId = Number.parseInt(params.id, 10);

  if (!Number.isFinite(taskId)) {
    return <ErrorState title="任务不存在" message="链接里的任务编号不合法" />;
  }

  let task: TaskDetail;
  try {
    task = await serverApi.get<TaskDetail>(`/tasks/${taskId}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    return <ErrorState title="任务加载失败" message={errorMessage(error)} />;
  }

  const category = TASK_CATEGORY[task.category];
  const isOwner = task.publisher_id === user.id;

  return (
    <div>
      <PageHeader title={task.title} backHref="/tasks" backLabel="返回大厅" />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card>
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-ink-100 text-ink-600 ring-ink-200">
                <span aria-hidden className="mr-0.5">
                  {category.emoji}
                </span>
                {category.label}
              </Badge>
              <TaskStatusBadge status={task.status} />
              <span className="text-xs text-ink-400">
                发布于 <Time value={task.created_at} mode="relative" />
              </span>
            </div>

            <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-ink-700">
              {task.description}
            </p>

            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-100 pt-4 text-sm">
              <div>
                <dt className="text-ink-500">赏金</dt>
                <dd className="mt-0.5">
                  <Money value={task.reward} size="lg" />
                </dd>
              </div>
              <div>
                <dt className="text-ink-500">地点</dt>
                <dd className="mt-0.5 text-ink-800">{task.place}</dd>
              </div>
              <div>
                <dt className="text-ink-500">截止时间</dt>
                <dd className="mt-0.5 text-ink-800">
                  <Time value={task.deadline} mode="datetime" />
                </dd>
              </div>
              <div>
                <dt className="text-ink-500">申请人数</dt>
                <dd className="mt-0.5 text-ink-800">{task.apply_count} 人</dd>
              </div>
            </dl>
          </Card>

          <Card title="雇主信息">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[15px] font-medium text-ink-900">
                  {task.publisher_nickname ?? '匿名同学'}
                </p>
                <p className="mt-0.5 text-xs text-ink-500">
                  平台担保交易：赏金先冻结，验收后打款给接单人
                </p>
              </div>
              <CreditBadge score={task.publisher_credit_score} />
            </div>
          </Card>
        </div>

        <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <Card title={isOwner ? '管理这个任务' : '我要接这单'}>
            <TaskActions task={task} user={user} />
          </Card>

          <Card>
            <h3 className="text-sm font-semibold text-ink-800">交易流程</h3>
            <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-ink-500">
              <li>1. 你申请 → 雇主从申请人里选一位（其余自动取消）</li>
              <li>2. 平台冻结赏金，你按约定完成任务并上传凭证</li>
              <li>3. 雇主验收通过 → 赏金结算进你的钱包</li>
              <li>4. 任何一方有异议，48 小时内可申诉，平台仲裁</li>
            </ol>
          </Card>
        </aside>
      </div>
    </div>
  );
}
