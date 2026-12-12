/** 订单相关的服务端取数（RSC 用；浏览器侧请用 `features/order/api.ts`）。 */
import { buildQuery } from '@/lib/query';
import { serverApi } from '@/lib/server-api';
import type { OrderDetail, OrderEvent, OrderListItem, OrderStatus, Paginated } from '@/types/api';

export interface ServerOrderListParams {
  role?: 'all' | 'employer' | 'taker';
  status?: OrderStatus | null;
  page?: number;
  page_size?: number;
}

export function serverListOrders(params: ServerOrderListParams = {}): Promise<Paginated<OrderListItem>> {
  return serverApi.get<Paginated<OrderListItem>>(`/orders${buildQuery({ ...params })}`);
}

export function serverGetOrder(orderId: number): Promise<OrderDetail> {
  return serverApi.get<OrderDetail>(`/orders/${orderId}`);
}

export function serverListOrderEvents(orderId: number): Promise<OrderEvent[]> {
  return serverApi.get<OrderEvent[]>(`/orders/${orderId}/events`);
}
