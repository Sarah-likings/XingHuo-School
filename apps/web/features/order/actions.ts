/**
 * 订单状态 × 角色 → 可执行动作（《技术要求》3.8 的唯一实现）。
 *
 * 页面只负责把 `key` 映射到具体请求，**不要**在 JSX 里写 `status === 'ASSIGNED' && ...`。
 * 任何一个不可用动作都必须带 `reason`，按钮上会以 title 展示给用户。
 */
import type { OrderStatus } from '@/types/api';

export type OrderRole = 'employer' | 'taker' | 'other';

export type OrderActionKey =
  | 'viewApplies'
  | 'assign'
  | 'cancel'
  | 'apply'
  | 'viewProgress'
  | 'urge'
  | 'deliver'
  | 'accept'
  | 'appeal'
  | 'review'
  | 'addEvidence'
  | 'contact';

export interface OrderAction {
  key: OrderActionKey;
  label: string;
  tone: 'primary' | 'secondary' | 'ghost' | 'danger';
  /** 不可用原因；为空表示可点 */
  reason?: string;
  /** 二次确认文案 */
  confirm?: string;
  /** 跳转型动作（点击即导航，不请求接口） */
  href?: string;
}

export interface OrderActionContext {
  status: OrderStatus;
  role: OrderRole;
  /** 当前用户是否已评价 */
  hasReviewed?: boolean;
  /** 接单人是否已实名（未认证不能交付） */
  verified?: boolean;
  /** 交付至今小时数，用于「7 天内评价」限制 */
  hoursSinceCompleted?: number | null;
}

const REVIEW_WINDOW_HOURS = 24 * 7;

const notMyOrder: OrderAction = {
  key: 'contact',
  label: '联系对方',
  tone: 'secondary',
  reason: '你不是该订单的雇主或接单人',
};

export function getActions(context: OrderActionContext): OrderAction[] {
  const { status, role, hasReviewed = false, verified = true, hoursSinceCompleted = null } = context;

  if (role === 'other') return [notMyOrder];

  const reviewAction = (): OrderAction => {
    if (hasReviewed) {
      return { key: 'review', label: '已评价', tone: 'secondary', reason: '你已经评价过这笔订单' };
    }
    if (hoursSinceCompleted !== null && hoursSinceCompleted > REVIEW_WINDOW_HOURS) {
      return { key: 'review', label: '评价', tone: 'secondary', reason: '已超过 7 天评价期' };
    }
    return { key: 'review', label: '评价', tone: 'primary' };
  };

  switch (status) {
    case 'OPEN':
      if (role === 'employer') {
        return [
          { key: 'viewApplies', label: '查看申请', tone: 'primary' },
          { key: 'cancel', label: '取消任务', tone: 'ghost', confirm: '取消后任务下架，确定取消吗？' },
        ];
      }
      return [{ key: 'apply', label: '申请接单', tone: 'primary' }];

    case 'ASSIGNED':
      if (role === 'employer') {
        return [
          { key: 'viewProgress', label: '查看进度', tone: 'primary' },
          { key: 'urge', label: '催办', tone: 'secondary' },
          { key: 'appeal', label: '申诉', tone: 'ghost', confirm: '申诉后进入平台仲裁，48～72 小时出结果' },
        ];
      }
      return [
        {
          key: 'deliver',
          label: '上传凭证交付',
          tone: 'primary',
          reason: verified ? undefined : '完成校园认证后才能交付',
        },
        { key: 'appeal', label: '申诉', tone: 'ghost', confirm: '申诉后进入平台仲裁，48～72 小时出结果' },
      ];

    case 'DELIVERED':
      if (role === 'employer') {
        // 后端只支持 ASSIGNED → OPEN 的违约回退，DELIVERED 无法直接「拒收」，
        // 因此这里只有「验收通过」与「申诉」（申诉理由即拒收原因，走平台裁决）。
        return [
          { key: 'accept', label: '验收通过', tone: 'primary', confirm: '验收通过将立即结算赏金给接单人' },
          { key: 'appeal', label: '申诉', tone: 'ghost', confirm: '申诉后进入平台仲裁，48～72 小时出结果' },
        ];
      }
      return [
        {
          key: 'contact',
          label: '等待验收',
          tone: 'secondary',
          reason: '接单人已交付，等待雇主验收（48 小时内未处理会自动验收）',
        },
      ];

    case 'COMPLETED':
      return [reviewAction()];

    case 'APPEALING':
      return [
        { key: 'addEvidence', label: '补充证据', tone: 'primary' },
        {
          key: 'review',
          label: '评价',
          tone: 'secondary',
          reason: '仲裁结束后才能评价',
        },
      ];

    case 'CANCELLED':
    case 'REFUNDED':
      return [
        {
          key: 'contact',
          label: '订单已结束',
          tone: 'secondary',
          reason: status === 'REFUNDED' ? '赏金已退回雇主' : '任务已取消',
        },
      ];

    default:
      return [];
  }
}
