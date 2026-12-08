import { api } from '@/lib/fetcher';
import { buildQuery } from '@/lib/query';
import type { Paginated, Post, Report, VerifyRecord, VerifyStatus } from '@/types/api';

/** 认证审核台（status 传 'ALL' 查看全部） */
export function listVerifies(
  status: VerifyStatus | 'ALL' = 'PENDING',
  page = 1,
  pageSize = 20,
): Promise<Paginated<VerifyRecord>> {
  return api.get<Paginated<VerifyRecord>>(
    `/admin/verify${buildQuery({ status, page, page_size: pageSize })}`,
  );
}

export function reviewVerify(
  verifyId: number,
  approve: boolean,
  rejectReason?: string,
): Promise<VerifyRecord> {
  return api.post<VerifyRecord>(`/admin/verify/${verifyId}`, {
    approve,
    reject_reason: rejectReason ?? null,
  });
}

export function arbitrateOrder(
  orderId: number,
  decision: 'REFUND' | 'SETTLE',
  remark: string,
): Promise<unknown> {
  return api.post(`/admin/orders/${orderId}/arbitrate`, { decision, remark });
}

export function checkOverdue(): Promise<{ processed: number }> {
  return api.post<{ processed: number }>('/admin/orders/check-overdue');
}

export function reconcile(): Promise<Record<string, unknown>> {
  return api.post<Record<string, unknown>>('/admin/orders/reconcile');
}

export function auditPost(postId: number, approve: boolean, rejectReason?: string): Promise<Post> {
  return api.post<Post>(`/admin/posts/${postId}/audit`, {
    approve,
    reject_reason: rejectReason ?? null,
  });
}

export function listReports(page = 1, pageSize = 20): Promise<Paginated<Report>> {
  return api.get<Paginated<Report>>(`/admin/reports${buildQuery({ page, page_size: pageSize })}`);
}

export function handleReport(reportId: number, approve: boolean, decision: string): Promise<Report> {
  return api.post<Report>(`/admin/reports/${reportId}/handle`, { approve, decision });
}
