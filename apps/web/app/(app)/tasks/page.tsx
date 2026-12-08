import Link from 'next/link';

import { PageHeader } from '@/components/business/PageHeader';
import { TaskCard } from '@/components/business/TaskCard';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { TaskFilters } from '@/features/task/TaskFilters';
import { ApiError, errorMessage } from '@/lib/fetcher';
import { PAGE_SIZE } from '@/lib/constants';
import { buildQuery } from '@/lib/query';
import { serverApi } from '@/lib/server-api';
import type { Paginated, Task } from '@/types/api';

export const metadata = { title: '任务大厅' };

/** 大厅允许 30 秒缓存（《技术要求》3.4） */
export const revalidate = 30;

interface HallSearchParams {
  category?: string;
  min_reward?: string;
  max_reward?: string;
  page?: string;
}

export default async function TasksPage({ searchParams }: { searchParams: HallSearchParams }) {
  const page = Math.max(1, Number.parseInt(searchParams.page ?? '1', 10) || 1);
  const query = buildQuery({
    page,
    page_size: PAGE_SIZE,
    category: searchParams.category,
    min_reward: searchParams.min_reward,
    max_reward: searchParams.max_reward,
  });

  let data: Paginated<Task> | null = null;
  let error: string | null = null;
  try {
    data = await serverApi.get<Paginated<Task>>(`/tasks${query}`, { revalidate: 30, tags: ['tasks'] });
  } catch (err) {
    error = errorMessage(err instanceof ApiError ? err : err);
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;

  return (
    <div>
      <PageHeader
        title="任务大厅"
        description="校内同学发布的互助需求，赏金由平台担保"
        actions={
          <Link href="/tasks/new">
            <Button size="sm" leftIcon={<span aria-hidden>＋</span>}>
              发布
            </Button>
          </Link>
        }
      />

      <TaskFilters
        category={searchParams.category}
        minReward={searchParams.min_reward}
        maxReward={searchParams.max_reward}
      />

      {error ? (
        <ErrorState title="大厅加载失败" message={error} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="暂时没有任务"
          description="换个分类或赏金区间试试，也可以自己发一个"
          action={
            <Link href="/tasks/new">
              <Button size="sm">发布任务</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {data.items.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>

          <Pagination current={page} totalPages={totalPages} searchParams={searchParams} />
        </>
      )}
    </div>
  );
}

function Pagination({
  current,
  totalPages,
  searchParams,
}: {
  current: number;
  totalPages: number;
  searchParams: HallSearchParams;
}) {
  if (totalPages <= 1) return null;

  const makeHref = (target: number) => {
    const next = new URLSearchParams();
    if (searchParams.category) next.set('category', searchParams.category);
    if (searchParams.min_reward) next.set('min_reward', searchParams.min_reward);
    if (searchParams.max_reward) next.set('max_reward', searchParams.max_reward);
    next.set('page', String(target));
    return `/tasks?${next.toString()}`;
  };

  return (
    <nav className="mt-6 flex items-center justify-between gap-3" aria-label="分页">
      {current > 1 ? (
        <Link href={makeHref(current - 1)}>
          <Button variant="secondary" size="sm">
            上一页
          </Button>
        </Link>
      ) : (
        <Button variant="secondary" size="sm" disabled disabledReason="已经是第一页">
          上一页
        </Button>
      )}

      <span className="text-sm text-ink-500">
        第 {current} / {totalPages} 页
      </span>

      {current < totalPages ? (
        <Link href={makeHref(current + 1)}>
          <Button variant="secondary" size="sm">
            下一页
          </Button>
        </Link>
      ) : (
        <Button variant="secondary" size="sm" disabled disabledReason="已经是最后一页">
          下一页
        </Button>
      )}
    </nav>
  );
}
