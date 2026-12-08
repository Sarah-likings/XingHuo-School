import Link from 'next/link';

import { PageHeader } from '@/components/business/PageHeader';
import { CreditBadge, VerifyStatusBadge } from '@/components/business/StatusBadge';
import { Button } from '@/components/ui/Button';
import { requireSessionUser } from '@/lib/session';
import { serverApi } from '@/lib/server-api';
import { ROLE_LABEL } from '@/lib/constants';
import type { VerifyRecord, VerifyStatus, Wallet } from '@/types/api';

export const metadata = { title: '我的' };
export const dynamic = 'force-dynamic';

export default async function MePage() {
  const user = await requireSessionUser('/me');

  let verify: VerifyRecord | null = null;
  try {
    verify = await serverApi.get<VerifyRecord | null>('/verify/me', { revalidate: 0 });
  } catch {
    verify = null;
  }

  let wallet: Wallet | null = null;
  try {
    wallet = await serverApi.get<Wallet>('/wallet', { revalidate: 0 });
  } catch {
    wallet = null;
  }

  const verifyStatus: VerifyStatus | 'NONE' = user.verified
    ? 'APPROVED'
    : (verify?.status ?? 'NONE');

  return (
    <div className="space-y-5">
      <PageHeader title="我的" description="账号、认证与资金的总览；具体明细请进钱包与订单。" />

      <section className="rounded-card bg-white p-5 shadow-card ring-1 ring-ink-100">
        <div className="flex items-start gap-4">
          <span
            className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xl font-semibold text-brand-600"
            aria-hidden
          >
            {user.nickname.slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-semibold text-ink-900">{user.nickname}</h2>
              {verifyStatus === 'NONE' ? (
                <span className="rounded-full bg-ink-100 px-2 py-0.5 text-[11px] text-ink-500">
                  未认证
                </span>
              ) : (
                <VerifyStatusBadge status={verifyStatus} />
              )}
              <CreditBadge score={user.credit_score} />
            </div>
            <p className="mt-1 text-xs text-ink-400">
              {user.account} · {ROLE_LABEL[user.role]}
              {user.student_no ? ` · 学号 ${user.student_no}` : ''}
            </p>
            <p className="mt-1 text-xs text-ink-400">
              {[user.college, user.major, user.grade].filter(Boolean).join(' · ') || '未填写院系信息'}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-ink-100 pt-4 text-center">
          <div>
            <p className="text-xs text-ink-400">可用余额</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-ink-900">
              {wallet ? `¥${wallet.available}` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-ink-400">冻结中</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-warning">
              {wallet ? `¥${wallet.frozen}` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-ink-400">累计收入</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-success">
              {wallet ? `¥${wallet.total_income}` : '—'}
            </p>
          </div>
        </div>
      </section>

      <nav className="divide-y divide-ink-100 overflow-hidden rounded-card bg-white shadow-card ring-1 ring-ink-100">
        {[
          { href: '/verify', label: '校园认证', hint: verifyStatus === 'NONE' ? '未提交' : undefined },
          { href: '/wallet', label: '我的钱包', hint: '余额与流水' },
          { href: '/orders', label: '我的订单', hint: '发布与接单' },
          { href: '/messages', label: '消息', hint: '一对一沟通' },
          ...(user.role === 'admin'
            ? [{ href: '/admin/verify', label: '认证审核台', hint: '管理员' }]
            : []),
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex min-h-[52px] items-center justify-between px-4 py-3 text-sm text-ink-800 transition hover:bg-ink-50"
          >
            <span>{item.label}</span>
            <span className="text-xs text-ink-400">{item.hint ?? ''} ›</span>
          </Link>
        ))}
      </nav>

      <form action="/api/logout" method="post">
        <Button type="submit" variant="secondary" block>
          退出登录
        </Button>
      </form>

      <p className="pb-2 text-center text-[11px] text-ink-300">
        星火校园 · 校内互助交易平台 · 交易请留在平台内完成
      </p>
    </div>
  );
}
