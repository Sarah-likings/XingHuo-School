import Link from 'next/link';
import { notFound } from 'next/navigation';

import { OrderTimeline } from '@/components/business/OrderTimeline';
import { PageHeader } from '@/components/business/PageHeader';
import { OrderStatusBadge, TaskStatusBadge } from '@/components/business/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ErrorState, PermissionState } from '@/components/ui/Feedback';
import { Money } from '@/components/ui/Money';
import { Time } from '@/components/ui/Time';
import { OrderActions } from '@/features/order/OrderActions';
import { ApiError, errorMessage } from '@/lib/fetcher';
import { TASK_CATEGORY } from '@/lib/constants';
import { requireSessionUser } from '@/lib/session';
import { serverApi } from '@/lib/server-api';
import type { OrderDetail } from '@/types/api';

export const metadata = { title: '订单详情' };
export const dynamic = 'force-dynamic';

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  const user = await requireSessionUser();
  const orderId = Number.parseInt(params.id, 10);

  if (!Number.isFinite(orderId)) {
    return <ErrorState title="订单不存在" message="链接里的订单编号不合法" />;
  }

  let order: OrderDetail;
  try {
    order = await serverApi.get<OrderDetail>(`/orders/${orderId}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    if (error instanceof ApiError && error.status === 403) {
      return <PermissionState message="你不是这笔订单的雇主或接单人" />;
    }
    return <ErrorState title="订单加载失败" message={errorMessage(error)} />;
  }

  const category = TASK_CATEGORY[order.task.category];
  const counterpart =
    order.my_role === 'employer' ? order.taker_nickname : order.employer_nickname;

  return (
    <div>
      <PageHeader
        title={order.task.title}
        description={`订单 #${order.id}`}
        backHref="/orders"
        backLabel="返回订单列表"
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card>
            <div className="flex flex-wrap items-center gap-2">
              <OrderStatusBadge status={order.status} />
              <Badge className="bg-ink-100 text-ink-600 ring-ink-200">
                <span aria-hidden className="mr-0.5">
                  {category.emoji}
                </span>
                {category.label}
              </Badge>
              {order.my_role !== 'other' ? (
                <Badge className="bg-brand-50 text-brand-700 ring-brand-200">
                  {order.my_role === 'employer' ? '我是雇主' : '我是接单人'}
                </Badge>
              ) : null}
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-ink-500">赏金</dt>
                <dd className="mt-0.5">
                  <Money value={order.reward} size="lg" />
                </dd>
              </div>
              <div>
                <dt className="text-ink-500">对方</dt>
                <dd className="mt-0.5 text-ink-800">{counterpart ?? '待选定'}</dd>
              </div>
              <div>
                <dt className="text-ink-500">地点</dt>
                <dd className="mt-0.5 text-ink-800">{order.task.place}</dd>
              </div>
              <div>
                <dt className="text-ink-500">任务截止</dt>
                <dd className="mt-0.5 text-ink-800">
                  <Time value={order.task.deadline} mode="datetime" />
                </dd>
              </div>
              <div>
                <dt className="text-ink-500">创建时间</dt>
                <dd className="mt-0.5 text-ink-800">
                  <Time value={order.created_at} mode="datetime" />
                </dd>
              </div>
              <div>
                <dt className="text-ink-500">任务状态</dt>
                <dd className="mt-0.5">
                  <TaskStatusBadge status={order.task.status} />
                </dd>
              </div>
            </dl>

            {order.apply_note ? (
              <div className="mt-4 rounded-xl bg-ink-100 p-3 text-sm text-ink-700">
                <span className="font-medium text-ink-800">接单留言：</span>
                {order.apply_note}
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/tasks/${order.task_id}`} className="text-sm text-brand-600 hover:underline">
                查看任务详情
              </Link>
            </div>
          </Card>

          <Card title="流转记录">
            <OrderTimeline events={order.events} />
          </Card>
        </div>

        <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <Card title="我可以做什么">
            <OrderActions order={order} user={user} />
          </Card>

          <Card title="平台规则">
            <ul className="space-y-1.5 text-xs leading-relaxed text-ink-500">
              <li>· 赏金在选定接单人时冻结，验收通过后结算</li>
              <li>· 交付后 48 小时未处理，系统自动验收</li>
              <li>· 申诉由平台仲裁，48～72 小时出结果</li>
              <li>· 完成后 7 天内可评价，影响双方信用分</li>
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
