import { ORDER_STATUS } from '@/lib/constants';
import { cn } from '@/lib/cn';
import { Time } from '@/components/ui/Time';
import type { OrderEvent, OrderStatus } from '@/types/api';

const DOT_TONE: Record<OrderStatus, string> = {
  OPEN: 'bg-state-open',
  ASSIGNED: 'bg-state-assigned',
  DELIVERED: 'bg-state-delivered',
  COMPLETED: 'bg-state-completed',
  APPEALING: 'bg-state-appealing',
  CANCELLED: 'bg-state-cancelled',
  REFUNDED: 'bg-state-refunded',
};

/** 订单状态流转时间轴（后端 order_events 只增不改，按时间正序渲染） */
export function OrderTimeline({ events }: { events: OrderEvent[] }) {
  if (events.length === 0) {
    return <p className="text-sm text-ink-500">暂无流转记录</p>;
  }

  return (
    <ol className="relative space-y-4 pl-5">
      <span aria-hidden className="absolute left-[5px] top-1.5 h-[calc(100%-12px)] w-px bg-ink-200" />
      {events.map((event) => {
        const meta = ORDER_STATUS[event.to_status];
        return (
          <li key={event.id} className="relative">
            <span
              aria-hidden
              className={cn(
                'absolute -left-5 top-1 size-2.5 rounded-full ring-2 ring-white',
                DOT_TONE[event.to_status],
              )}
            />
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-sm font-medium text-ink-800">
                {ORDER_STATUS[event.from_status].label} → {meta.label}
              </span>
              <Time value={event.created_at} mode="datetime" className="text-xs" />
            </div>
            {event.remark ? (
              <p className="mt-0.5 text-xs leading-relaxed text-ink-500">{event.remark}</p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
