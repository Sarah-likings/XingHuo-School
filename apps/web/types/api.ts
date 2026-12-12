/**
 * 接口类型（与后端 `apps/api/app/schemas/*.py` 一一对应）。
 *
 * 《技术要求》2.1 要求「前端从 /openapi.json 生成类型，不手写接口类型」。
 * 这里保留一份手写的最小镜像，理由：
 *   1) 骨架期后端尚未部署，`npm run gen:types` 拿不到 openapi.json；
 *   2) 生成物放在 `types/openapi.d.ts`，等后端起来后执行一次即可替换本文件中的同名类型。
 * 约定：字段名严格 snake_case（与后端一致），不在这里做驼峰映射。
 */

/** 金额：后端 Decimal 序列化后是字符串；FastAPI 的 jsonable_encoder 也可能输出数字，两者都接受 */
export type MoneyValue = string | number;

/** ISO 8601 带时区字符串 */
export type ISODateTime = string;

export type Role = 'student' | 'admin';

export type OrderStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'APPEALING'
  | 'CANCELLED'
  | 'REFUNDED';

export type TaskStatus = 'OPEN' | 'ASSIGNED' | 'CANCELLED';

export type TaskCategory = 'EXPRESS' | 'TUTOR' | 'REPAIR' | 'PRINT' | 'ERRAND' | 'OTHER';

export type VerifyStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type FundFlowType = 'RECHARGE' | 'FREEZE' | 'SETTLE' | 'REFUND' | 'CLEAR';

export type ReportStatus = 'PENDING' | 'DECIDED' | 'REJECTED';

export type PostAuditStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type MessageType = 'TEXT' | 'IMAGE';

/** 与《技术要求》2.3 错误码表一致 */
export type ErrorCode =
  | 'OK'
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'INSUFFICIENT_BALANCE'
  | 'FORBIDDEN'
  | 'NOT_VERIFIED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'TASK_TAKEN'
  | 'DUPLICATE'
  | 'VALIDATION_FAILED'
  | 'TOO_MANY_REQUESTS'
  | 'INTERNAL_ERROR'
  | 'SERVICE_UNAVAILABLE';

/** 统一响应包体 */
export interface ApiEnvelope<T> {
  code: ErrorCode;
  msg: string;
  data: T;
}

/** 列表统一结构 */
export interface Paginated<T> {
  items: T[];
  page: number;
  page_size: number;
  total: number;
}

export interface User {
  id: number;
  account: string;
  nickname: string;
  student_no: string | null;
  name: string | null;
  role: Role;
  verified: boolean;
  college: string | null;
  major: string | null;
  grade: string | null;
  credit_score: number;
}

export interface Task {
  id: number;
  publisher_id: number;
  category: TaskCategory;
  title: string;
  description: string;
  reward: MoneyValue;
  place: string;
  deadline: ISODateTime | null;
  status: TaskStatus;
  apply_count: number;
  created_at: ISODateTime;
}

export interface TaskDetail extends Task {
  publisher_nickname: string | null;
  publisher_credit_score: number | null;
}

export interface TaskListQuery {
  page?: number;
  page_size?: number;
  category?: TaskCategory | null;
  min_reward?: string | null;
  max_reward?: string | null;
}

export interface TaskCreatePayload {
  category: TaskCategory;
  title: string;
  description: string;
  reward: string;
  place: string;
  deadline: ISODateTime;
}

export interface AIDraft {
  category: TaskCategory;
  title: string;
  description: string;
  reward: MoneyValue | null;
  place: string | null;
  deadline: ISODateTime;
}

export interface Order {
  id: number;
  task_id: number;
  employer_id: number;
  taker_id: number | null;
  status: OrderStatus;
  reward: MoneyValue | null;
  apply_note: string | null;
  assigned_at: ISODateTime | null;
  delivered_at: ISODateTime | null;
  completed_at: ISODateTime | null;
  created_at: ISODateTime;
}

export interface OrderListItem extends Order {
  /** 列表接口补充的展示字段 */
  task_title: string | null;
  counterpart_nickname: string | null;
  my_role: 'employer' | 'taker' | 'other';
}

export interface OrderTaskBrief {
  id: number;
  title: string;
  category: TaskCategory;
  reward: MoneyValue;
  place: string;
  deadline: ISODateTime | null;
  status: TaskStatus;
}

export interface OrderEvent {
  id: number;
  order_id: number;
  from_status: OrderStatus;
  to_status: OrderStatus;
  operator_id: number | null;
  remark: string | null;
  created_at: ISODateTime;
}

export interface OrderDetail extends Order {
  task: OrderTaskBrief;
  employer_nickname: string | null;
  taker_nickname: string | null;
  my_role: 'employer' | 'taker' | 'other';
  has_reviewed: boolean;
  events: OrderEvent[];
}

export interface ApplyItem {
  order_id: number;
  taker_id: number;
  taker_nickname: string | null;
  taker_credit_score: number | null;
  note: string | null;
  status: OrderStatus;
  created_at: ISODateTime;
}

export interface Wallet {
  available: MoneyValue;
  frozen: MoneyValue;
  total_income: MoneyValue;
}

export interface FundFlow {
  id: number;
  order_id: number | null;
  type: FundFlowType;
  amount: MoneyValue;
  balance_after: MoneyValue;
  remark: string | null;
  created_at: ISODateTime;
}

export interface ChatSession {
  id: number;
  task_id: number;
  employer_id: number;
  taker_id: number;
  last_msg_at: ISODateTime | null;
  unread_employer: number;
  unread_taker: number;
  task_title: string | null;
  employer_nickname: string | null;
  taker_nickname: string | null;
}

export interface Message {
  id: number;
  session_id: number;
  sender_id: number;
  type: MessageType;
  content: string | null;
  read_flag: boolean;
  created_at: ISODateTime;
}

export interface Review {
  id: number;
  order_id: number;
  from_user: number;
  to_user: number;
  score: number;
  comment: string | null;
  is_late: boolean;
}

export interface Report {
  id: number;
  target_type: string;
  target_id: number;
  reporter_id: number;
  type: string;
  detail: string;
  status: ReportStatus;
  decision: string | null;
  handled_by: number | null;
  handled_at: ISODateTime | null;
  created_at: ISODateTime;
}

export interface Post {
  id: number;
  author_id: number;
  content: string;
  audit_status: PostAuditStatus;
  reject_reason: string | null;
  created_at: ISODateTime;
}

export interface VerifyRecord {
  id: number;
  user_id: number;
  status: VerifyStatus;
  student_no: string;
  name: string;
  college: string | null;
  major: string | null;
  grade: string | null;
  reject_reason: string | null;
  reviewed_by: number | null;
  reviewed_at: ISODateTime | null;
}

/** 422 响应的字段级错误（FastAPI detail 数组元素） */
export interface ValidationItem {
  loc: (string | number)[];
  msg: string;
  type: string;
}
