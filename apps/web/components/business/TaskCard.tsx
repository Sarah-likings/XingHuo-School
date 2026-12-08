import Link from 'next/link';

import { Badge } from '@/components/ui/Badge';
import { Money } from '@/components/ui/Money';
import { Time } from '@/components/ui/Time';
import { TASK_CATEGORY } from '@/lib/constants';
import { truncate } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { Task } from '@/types/api';

export interface TaskCardProps {
  task: Task;
  /** 是否展示「N 人申请」 */
  showApplyCount?: boolean;
  className?: string;
}

export function TaskCard({ task, showApplyCount = true, className }: TaskCardProps) {
  const category = TASK_CATEGORY[task.category];
  const overdue = task.deadline ? new Date(task.deadline).getTime() < Date.now() : false;

  return (
    <Link
      href={`/tasks/${task.id}`}
      className={cn(
        'group block rounded-card bg-white p-4 shadow-card ring-1 ring-ink-200/60 transition-shadow',
        'hover:shadow-float focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Badge className="bg-ink-100 text-ink-600 ring-ink-200">
              <span aria-hidden className="mr-0.5">
                {category.emoji}
              </span>
              {category.label}
            </Badge>
            {task.status !== 'OPEN' ? (
              <Badge className="bg-state-cancelled/10 text-state-cancelled ring-state-cancelled/25">
                {task.status === 'ASSIGNED' ? '已选定' : '已取消'}
              </Badge>
            ) : null}
          </div>
          <h3 className="mt-2 truncate text-[15px] font-semibold text-ink-900 group-hover:text-brand-600">
            {task.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink-500">
            {truncate(task.description, 90)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <Money value={task.reward} size="lg" />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
        <span className="inline-flex items-center gap-1">
          <span aria-hidden>📍</span>
          {task.place}
        </span>
        {task.deadline ? (
          <span className={cn('inline-flex items-center gap-1', overdue && 'text-danger')}>
            <span aria-hidden>⏰</span>
            <Time value={task.deadline} mode={overdue ? 'date' : 'remaining'} />
          </span>
        ) : null}
        {showApplyCount ? (
          <span className="inline-flex items-center gap-1">
            <span aria-hidden>🙋</span>
            {task.apply_count} 人申请
          </span>
        ) : null}
        <span className="ml-auto inline-flex items-center gap-1 text-ink-400">
          <Time value={task.created_at} mode="relative" />
        </span>
      </div>
    </Link>
  );
}

/** 骨架卡片，供列表 useSuspense 或 loading.tsx 复用 */
export function TaskCardSkeleton() {
  return (
    <div className="rounded-card bg-white p-4 shadow-card ring-1 ring-ink-200/60">
      <div className="h-5 w-16 animate-pulse rounded-full bg-ink-100" />
      <div className="mt-3 h-4 w-2/3 animate-pulse rounded bg-ink-100" />
      <div className="mt-2 h-3 w-full animate-pulse rounded bg-ink-100" />
      <div className="mt-4 h-3 w-1/3 animate-pulse rounded bg-ink-100" />
    </div>
  );
}
