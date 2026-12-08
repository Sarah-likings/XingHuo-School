import { Badge } from '@/components/ui/Badge';
import { ORDER_STATUS, TASK_STATUS, VERIFY_STATUS } from '@/lib/constants';
import type { OrderStatus, TaskStatus, VerifyStatus } from '@/types/api';

export function OrderStatusBadge({ status, hint = true }: { status: OrderStatus; hint?: boolean }) {
  const meta = ORDER_STATUS[status];
  return (
    <Badge dot title={hint ? meta.hint : undefined} className={meta.className} size="md">
      {meta.label}
    </Badge>
  );
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const className =
    status === 'OPEN'
      ? 'bg-state-open/10 text-state-open ring-state-open/25'
      : status === 'ASSIGNED'
        ? 'bg-state-assigned/10 text-state-assigned ring-state-assigned/25'
        : 'bg-state-cancelled/10 text-state-cancelled ring-state-cancelled/25';
  return (
    <Badge className={className} size="md">
      {TASK_STATUS[status]}
    </Badge>
  );
}

export function VerifyStatusBadge({ status }: { status: VerifyStatus }) {
  const meta = VERIFY_STATUS[status];
  return (
    <Badge className={meta.className} size="md" dot>
      {meta.label}
    </Badge>
  );
}

/** 信用分：低于 60 标红提示 */
export function CreditBadge({ score }: { score: number | null | undefined }) {
  if (score === null || score === undefined) return null;
  const tone =
    score >= 80
      ? 'bg-state-completed/10 text-state-completed ring-state-completed/25'
      : score >= 60
        ? 'bg-state-assigned/10 text-state-assigned ring-state-assigned/25'
        : 'bg-danger/10 text-danger ring-danger/25';
  return (
    <Badge className={tone} title={`信用分 ${score}`}>
      信用 {score}
    </Badge>
  );
}
