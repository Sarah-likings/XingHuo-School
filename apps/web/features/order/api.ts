import { api } from '@/lib/fetcher';
import { buildQuery } from '@/lib/query';
import type {
  ApplyItem,
  OrderDetail,
  OrderEvent,
  OrderListItem,
  OrderStatus,
  Paginated,
  Review,
} from '@/types/api';

export interface OrderListParams {
  role?: 'all' | 'employer' | 'taker';
  status?: OrderStatus | null;
  page?: number;
  page_size?: number;
}

/** 我的订单列表（浏览器侧；RSC 用 `api.server.ts`） */
export function listOrders(params: OrderListParams = {}): Promise<Paginated<OrderListItem>> {
  return api.get<Paginated<OrderListItem>>(`/orders${buildQuery({ ...params })}`);
}

export function getOrder(orderId: number): Promise<OrderDetail> {
  return api.get<OrderDetail>(`/orders/${orderId}`);
}

export function listOrderEvents(orderId: number): Promise<OrderEvent[]> {
  return api.get<OrderEvent[]>(`/orders/${orderId}/events`);
}

/** 某任务的全部申请（仅雇主） */
export function listApplies(taskId: number): Promise<ApplyItem[]> {
  return api.get<ApplyItem[]>(`/tasks/${taskId}/applies`);
}

export function assignOrder(orderId: number, takerId: number): Promise<unknown> {
  return api.post(`/orders/${orderId}/assign`, { taker_id: takerId });
}

export function deliverOrder(orderId: number, note?: string): Promise<unknown> {
  return api.post(`/orders/${orderId}/deliver`, note ? { note } : undefined);
}

export function acceptOrder(orderId: number): Promise<unknown> {
  return api.post(`/orders/${orderId}/accept`);
}

/** 违约回退：仅 ASSIGNED → OPEN（接单人迟迟不动手时使用） */
export function reopenOrder(orderId: number): Promise<unknown> {
  return api.post(`/orders/${orderId}/reopen`);
}

export function appealOrder(orderId: number, reason: string): Promise<unknown> {
  return api.post(`/orders/${orderId}/appeal`, { reason });
}

export function createReview(payload: {
  order_id: number;
  score: number;
  comment?: string;
}): Promise<Review> {
  return api.post<Review>('/reviews', payload);
}
