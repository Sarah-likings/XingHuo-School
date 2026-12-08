import Link from 'next/link';

import { PageHeader } from '@/components/business/PageHeader';
import { VerifyStatusBadge } from '@/components/business/StatusBadge';
import { Button } from '@/components/ui/Button';
import { errorMessage } from '@/lib/fetcher';
import { requireSessionUser } from '@/lib/session';
import { serverApi } from '@/lib/server-api';
import { Time } from '@/components/ui/Time';
import { VerifyForm } from '@/features/verify/VerifyForm';
import type { VerifyRecord } from '@/types/api';

export const metadata = { title: '校园认证' };
export const dynamic = 'force-dynamic';

export default async function VerifyPage() {
  const user = await requireSessionUser('/verify');

  let record: VerifyRecord | null = null;
  let failure: string | null = null;
  try {
    record = await serverApi.get<VerifyRecord | null>('/verify/me', { revalidate: 0 });
  } catch (error) {
    failure = errorMessage(error);
  }

  const approved = user.verified || record?.status === 'APPROVED';
  const pending = record?.status === 'PENDING';

  return (
    <div className="space-y-5">
      <PageHeader
        title="校园认证"
        description="实名之后才能发布任务与接单，赏金结算也需要实名账户。"
        actions={
          <Link href="/tasks">
            <Button variant="secondary" size="sm">
              回到大厅
            </Button>
          </Link>
        }
      />

      {failure ? (
        <p className="rounded-card bg-danger/10 p-4 text-sm text-danger">{failure}</p>
      ) : approved ? (
        <div className="rounded-card bg-white p-6 shadow-card ring-1 ring-ink-100">
          <div className="flex items-center gap-2">
            <VerifyStatusBadge status="APPROVED" />
            <span className="text-sm text-ink-500">已通过校园认证</span>
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-ink-400">学号</dt>
              <dd className="mt-0.5 text-ink-800">{record?.student_no ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-400">姓名</dt>
              <dd className="mt-0.5 text-ink-800">{record?.name ?? user.name ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-400">学院 / 专业</dt>
              <dd className="mt-0.5 text-ink-800">
                {[record?.college, record?.major].filter(Boolean).join(' · ') || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-400">审核时间</dt>
              <dd className="mt-0.5 text-ink-800">
                <Time value={record?.reviewed_at ?? null} mode="datetime" />
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-ink-400">
            认证信息不可自行修改；如学号有误请通过生活帖或私聊联系管理员。
          </p>
        </div>
      ) : pending ? (
        <div className="rounded-card bg-white p-6 shadow-card ring-1 ring-ink-100">
          <div className="flex items-center gap-2">
            <VerifyStatusBadge status="PENDING" />
            <span className="text-sm text-ink-500">已提交，等待管理员审核</span>
          </div>
          <p className="mt-3 text-sm text-ink-500">
            提交信息：{record?.student_no} · {record?.name}
            {record?.college ? ` · ${record.college}` : ''}
          </p>
          <p className="mt-2 text-xs text-ink-400">
            通常 1 个工作日内完成审核；结果不影响你浏览任务大厅。
          </p>
        </div>
      ) : (
        <div className="rounded-card bg-white p-5 shadow-card ring-1 ring-ink-100 sm:p-6">
          {record?.status === 'REJECTED' && record.reject_reason ? (
            <div className="mb-4 rounded-lg bg-danger/10 px-3 py-2 text-xs leading-relaxed text-danger">
              上次提交被驳回：{record.reject_reason}
              <span className="ml-1 text-danger/70">请修正后重新提交。</span>
            </div>
          ) : null}
          <VerifyForm
            defaultStudentNo={record?.student_no ?? user.student_no ?? ''}
            defaultName={record?.name ?? user.name ?? ''}
            defaultCollege={record?.college ?? user.college ?? ''}
            defaultMajor={record?.major ?? user.major ?? ''}
            defaultGrade={record?.grade ?? user.grade ?? ''}
          />
        </div>
      )}
    </div>
  );
}
