import Link from 'next/link';

import { PageHeader } from '@/components/business/PageHeader';
import { OrderStatusBadge } from '@/components/business/StatusBadge';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { Money } from '@/components/ui/Money';
import { Time } from '@/components/ui/Time';
import { buildQuery } from '@/lib/query';
import { serverListOrders } from '@/features/order/api.server';
import type { ServerOrderListParams } from '@/features/order/api.server';
import { errorMessage } from '@/lib/fetcher';
import { PAGE_SIZE } from '@/lib/constants';
import { cn } from '@/lib/cn';
import { requireSessionUser } from '@/lib/session';
import type { OrderListItem, OrderStatus } from '@/types/api';

export const metadata = { title: '我的订单' };
export const dynamic = 'force-dynamic';

const ROLE_TABS = [
  { value: 'all', label: '全部' },
  { value: 'employer', label: '我发布的' },
  { value: 'taker', label: '我接的' },
] as const;

const STATUS_FILTERS: Array<{ value: OrderStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: '全部状态' },
  { value: 'OPEN', label: '待选定' },
  { value: 'ASSIGNED', label: '进行中' },
  { value: 'DELIVERED', label: '待验收' },
  { value: 'COMPLETED', label: '已完成' },
  { value: 'APPEALING', label: '申诉中' },
  { value: 'CANCELLED', label: '已取消' },
  { value: 'REFUNDED', label: '已退款' },
];

function hrefFor(
  role: string,
  status: string | null,
  page: number,
): string {
  return `/orders${buildQuery({ role, status, page })}`;
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: { role?: string; status?: string; page?: string };
}) {
  const user = await requireSessionUser('/orders');
  const role: ServerOrderListParams['role'] =
    searchParams.role === 'employer'
      ? 'employer'
      : searchParams.role === 'taker'
        ? 'taker'
        : 'all';
  const status =
    searchParams.status && searchParams.status !== 'ALL'
      ? (searchParams.status as OrderStatus)
      : null;
  const page = Math.max(1, Number(searchParams.page ?? '1') || 1);

  let result: Awaited<ReturnType<typeof serverListOrders>> | null = null;
  let failure: string | null = null;
  try {
    result = await serverListOrders({ role, status, page, page_size: PAGE_SIZE });
  } catch (error) {
    failure = errorMessage(error);
  }

  const rows: OrderListItem[] = result?.items ?? [];
  const total = result?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <PageHeader
        title="我的订单"
        description="订单一旦进入已选定，赏金即被冻结；验收后结算给接单人。"
        actions={
          <Link href="/tasks/new">
            <Button size="md">发布任务</Button>
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {ROLE_TABS.map((tab) => (
          <Link
            key={tab.value}
            href={hrefFor(tab.value, status, 1)}
            className={cn(
              'inline-flex min-h-[40px] items-center rounded-full px-4 text-sm font-medium transition',
              role === tab.value
                ? 'bg-brand-500 text-white shadow-float'
                : 'bg-white text-ink-600 ring-1 ring-inset ring-ink-200 hover:bg-ink-50',
            )}
          >
            {tab.label}
          </Link>
        ))}
        <span className="mx-1 h-5 w-px bg-ink-200" aria-hidden />
        {STATUS_FILTERS.map((filter) => (
          <Link
            key={filter.value}
            href={hrefFor(role, filter.value === 'ALL' ? null : filter.value, 1)}
            className={cn(
              'inline-flex min-h-[36px] items-center rounded-full px-3 text-xs font-medium transition',
              (status ?? 'ALL') === filter.value
                ? 'bg-ink-800 text-white'
                : 'bg-white text-ink-500 ring-1 ring-inset ring-ink-200 hover:bg-ink-50',
            )}
          >
            {filter.label}
          </Link>
        ))}
      </div>

      {failure ? (
        <ErrorState title="订单加载失败" message={failure} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="还没有订单"
          description="你发布的任务被接单，或你申请的任务被选中后，订单会出现在这里。"
          action={
            <Link href="/tasks/new">
              <Button variant="secondary">去发布任务</Button>
            </Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {rows.map((order) => (
            <li key={order.id}>
              <Link
                href={`/orders/${order.id}`}
                className="block rounded-card bg-white p-4 shadow-card ring-1 ring-ink-100 transition hover:shadow-float"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <OrderStatusBadge status={order.status} />
                      <span className="text-xs text-ink-400">
                        {order.my_role === 'employer'
                          ? '我是雇主'
                          : order.my_role === 'taker'
                            ? '我是接单人'
                            : '相关订单'}
                      </span>
                    </div>
                    <h2 className="mt-2 truncate text-base font-semibold text-ink-900">
                      {order.task_title ?? `订单 #${order.id}`}
                    </h2>
                    <p className="mt-1 text-xs text-ink-400">
                      对方：{order.counterpart_nickname ?? '—'} · 创建于{' '}
                      <Time value={order.created_at} mode="datetime" />
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Money value={order.reward} size="md" />
                    <p className="mt-1 text-xs text-ink-400">赏金</p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {user.role === 'admin' ? (
        <p className="text-xs text-ink-400">
          以管理员身份查看时展示的是你自己的订单；纠纷处理请去{' '}
          <Link href="/admin/verify" className="text-brand-600 underline">
            管理后台
          </Link>
          。
        </p>
      ) : null}

      {totalPages > 1 ? (
        <nav className="flex items-center justify-between pt-1" aria-label="分页">
          <Link
            href={hrefFor(role, status, Math.max(1, page - 1))}
            aria-disabled={page <= 1}
            className={cn(
              'inline-flex min-h-[44px] items-center rounded-lg px-4 text-sm ring-1 ring-inset ring-ink-200',
              page <= 1
                ? 'pointer-events-none bg-ink-50 text-ink-300'
                : 'bg-white text-ink-700 hover:bg-ink-50',
            )}
          >
            上一页
          </Link>
          <span className="text-xs text-ink-400">
            第 {page} / {totalPages} 页 · 共 {total} 条
          </span>
          <Link
            href={hrefFor(role, status, Math.min(totalPages, page + 1))}
            aria-disabled={page >= totalPages}
            className={cn(
              'inline-flex min-h-[44px] items-center rounded-lg px-4 text-sm ring-1 ring-inset ring-ink-200',
              page >= totalPages
                ? 'pointer-events-none bg-ink-50 text-ink-300'
                : 'bg-white text-ink-700 hover:bg-ink-50',
            )}
          >
            下一页
          </Link>
        </nav>
      ) : null}
    </div>
  );
}
