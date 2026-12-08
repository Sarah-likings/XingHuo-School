/**
 * 枚举与文案映射的唯一来源（《技术要求》3.2：禁止在页面里写枚举字面量）。
 * 值与后端 `app/core/enums.py` 严格一致。
 */
import type { FundFlowType, OrderStatus, Role, TaskCategory, TaskStatus, VerifyStatus } from '@/types/api';

interface StatusMeta {
  label: string;
  /** Tailwind 类：背景 + 文字 + 边框，供状态徽标复用 */
  className: string;
  hint: string;
}

export const ORDER_STATUS: Record<OrderStatus, StatusMeta> = {
  OPEN: { label: '待选定', className: 'bg-state-open/10 text-state-open ring-state-open/25', hint: '有人申请了，等你选定接单人' },
  ASSIGNED: { label: '进行中', className: 'bg-state-assigned/10 text-state-assigned ring-state-assigned/25', hint: '已选定接单人，赏金已冻结' },
  DELIVERED: { label: '待验收', className: 'bg-state-delivered/10 text-state-delivered ring-state-delivered/25', hint: '接单人已交付，等你验收' },
  COMPLETED: { label: '已完成', className: 'bg-state-completed/10 text-state-completed ring-state-completed/25', hint: '已验收，赏金已结算' },
  APPEALING: { label: '申诉中', className: 'bg-state-appealing/10 text-state-appealing ring-state-appealing/25', hint: '仲裁中，48～72 小时出结果' },
  CANCELLED: { label: '已取消', className: 'bg-state-cancelled/10 text-state-cancelled ring-state-cancelled/25', hint: '任务已取消' },
  REFUNDED: { label: '已退款', className: 'bg-state-refunded/10 text-state-refunded ring-state-refunded/25', hint: '赏金已退回' },
};

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'OPEN',
  'ASSIGNED',
  'DELIVERED',
  'COMPLETED',
];

export const TASK_CATEGORY: Record<TaskCategory, { label: string; emoji: string }> = {
  EXPRESS: { label: '快递代拿', emoji: '📦' },
  TUTOR: { label: '课程辅导', emoji: '📖' },
  REPAIR: { label: '电脑维修', emoji: '🛠️' },
  PRINT: { label: '资料打印', emoji: '🖨️' },
  ERRAND: { label: '跑腿', emoji: '🏃' },
  OTHER: { label: '其他', emoji: '✨' },
};

export const TASK_STATUS: Record<TaskStatus, string> = {
  OPEN: '待接单',
  ASSIGNED: '已选定',
  CANCELLED: '已取消',
};

export const VERIFY_STATUS: Record<VerifyStatus, { label: string; className: string }> = {
  PENDING: { label: '审核中', className: 'bg-state-assigned/10 text-state-assigned ring-state-assigned/25' },
  APPROVED: { label: '已认证', className: 'bg-state-completed/10 text-state-completed ring-state-completed/25' },
  REJECTED: { label: '已驳回', className: 'bg-danger/10 text-danger ring-danger/25' },
};

export const FUND_FLOW_TYPE: Record<FundFlowType, string> = {
  RECHARGE: '充值',
  FREEZE: '担保冻结',
  SETTLE: '结算打款',
  REFUND: '退款',
  CLEAR: '清算',
};

export const ROLE_LABEL: Record<Role, string> = {
  student: '学生',
  admin: '管理员',
};

/** 业务阈值（与后端 .env.example 保持一致，仅用于前端提示，不作为校验依据） */
export const BUSINESS_LIMITS = {
  orderAcceptTimeoutHours: 48,
  appealDecideTimeoutHours: 72,
  taskApplyLimit: 5,
  taskRewardMax: 500,
} as const;

/** 列表分页 */
export const PAGE_SIZE = 20;

export const NAV_ITEMS = [
  { href: '/tasks', label: '任务大厅', icon: '🏛️' },
  { href: '/orders', label: '我的订单', icon: '📋' },
  { href: '/messages', label: '消息', icon: '💬' },
  { href: '/wallet', label: '钱包', icon: '💰' },
  { href: '/me', label: '我的', icon: '👤' },
] as const;
