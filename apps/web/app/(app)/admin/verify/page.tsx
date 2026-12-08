import Link from 'next/link';

import { PageHeader } from '@/components/business/PageHeader';
import { Button } from '@/components/ui/Button';
import { PermissionState } from '@/components/ui/Feedback';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/fetcher';
import { requireSessionUser } from '@/lib/session';
import { serverApi } from '@/lib/server-api';
import { VerifyRow } from '@/features/admin/VerifyRow';
import type { Paginated, VerifyRecord, VerifyStatus } from '@/types/api';

export const metadata = { title: '认证审核台' };
export const dynamic = 'force-dynamic';

const TABS: Array<{ value: VerifyStatus | 'ALL'; label: string }> = [
  { value: 'PENDING', label: '待审核' },
  { value: 'APPROVED', label: '已通过' },
  { value: 'REJECTED', label: '已驳回' },
  { value: 'ALL', label: '全部' },
];

function normalizeStatus(raw: string | undefined): VerifyStatus | 'ALL' {
  if (raw === 'APPROVED' || raw === 'REJECTED' || raw === 'ALL') return raw;
  return 'PENDING';
}

export default async function AdminVerifyPage({
  searchParams,
}: {
  searchParams: { status?: string; page?: string };
}) {
  const user = await requireSessionUser('/admin/verify');
  if (user.role !== 'admin') {
    return (
      <PermissionState
        title="需要管理员权限"
        message="该页面仅对管理员开放，如需处理认证请使用管理员账号登录。"
        action={
          <Link href="/tasks">
            <Button variant="secondary">回到任务大厅</Button>
          </Link>
        }
      />
    );
  }

  const status = normalizeStatus(searchParams.status);
  const page = Math.max(1, Number(searchParams.page ?? '1') || 1);

  let result: Paginated<VerifyRecord> | null = null;
  let failure: string | null = null;
  try {
    result = await serverApi.get<Paginated<VerifyRecord>>(
      `/admin/verify?status=${status}&page=${page}&page_size=20`,
      { revalidate: 0 },
    );
  } catch (error) {
    failure = errorMessage(error);
  }

  const rows = result?.items ?? [];
  const total = result?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="space-y-5">
      <PageHeader
        title="认证审核台"
        description="核对学生证与学号/姓名是否一致；通过后用户才能发布与接单。"
      />

      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/admin/verify?status=${tab.value}`}
            className={cn(
              'inline-flex min-h-[40px] items-center rounded-full px-4 text-sm font-medium transition',
              status === tab.value
                ? 'bg-ink-800 text-white'
                : 'bg-white text-ink-600 ring-1 ring-inset ring-ink-200 hover:bg-ink-50',
            )}
          >
            {tab.label}
          </Link>
        ))}
        <span className="ml-auto text-xs text-ink-400">共 {total} 条</span>
      </div>

      {failure ? (
        <p className="rounded-card bg-danger/10 p-4 text-sm text-danger">{failure}</p>
      ) : rows.length === 0 ? (
        <p className="rounded-card bg-white p-8 text-center text-sm text-ink-400 shadow-card ring-1 ring-ink-100">
          {status === 'PENDING' ? '没有待审核的认证申请，稍后再来看。' : '这个状态下没有记录。'}
        </p>
      ) : (
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-card bg-white shadow-card ring-1 ring-ink-100">
          {rows.map((record) => (
            <VerifyRow key={record.id} record={record} />
          ))}
        </ul>
      )}

      {totalPages > 1 ? (
        <nav className="flex items-center justify-between">
          <Link
            href={`/admin/verify?status=${status}&page=${Math.max(1, page - 1)}`}
            className={cn(
              'text-sm',
              page <= 1 ? 'pointer-events-none text-ink-300' : 'text-brand-600 hover:underline',
            )}
          >
            上一页
          </Link>
          <span className="text-xs text-ink-400">
            第 {page} / {totalPages} 页
          </span>
          <Link
            href={`/admin/verify?status=${status}&page=${Math.min(totalPages, page + 1)}`}
            className={cn(
              'text-sm',
              page >= totalPages
                ? 'pointer-events-none text-ink-300'
                : 'text-brand-600 hover:underline',
            )}
          >
            下一页
          </Link>
        </nav>
      ) : null}
    </div>
  );
}
