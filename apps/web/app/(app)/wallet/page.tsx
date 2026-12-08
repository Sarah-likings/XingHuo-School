import Link from 'next/link';

import { PageHeader } from '@/components/business/PageHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { Money } from '@/components/ui/Money';
import { Time } from '@/components/ui/Time';
import { FUND_FLOW_TYPE, PAGE_SIZE } from '@/lib/constants';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/fetcher';
import { requireSessionUser } from '@/lib/session';
import { serverGetWallet, serverListFundFlows } from '@/features/wallet/api.server';
import type { FundFlow, FundFlowType, Paginated, Wallet } from '@/types/api';

export const metadata = { title: '我的钱包' };
export const dynamic = 'force-dynamic';

export default async function WalletPage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
  await requireSessionUser('/wallet');
  const page = Math.max(1, Number(searchParams.page ?? '1') || 1);

  let wallet: Wallet | null = null;
  let flows: Paginated<FundFlow> | null = null;
  let failure: string | null = null;
  try {
    [wallet, flows] = await Promise.all([
      serverGetWallet(),
      serverListFundFlows(page),
    ]);
  } catch (error) {
    failure = errorMessage(error);
  }

  const total = flows?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <PageHeader
        title="我的钱包"
        description="赏金在选定接单人时冻结，验收通过后结算；申诉由平台裁决后退款或强制结算。"
        actions={
          <Link href="/tasks">
            <Button variant="secondary">去赚赏金</Button>
          </Link>
        }
      />

      {failure ? (
        <ErrorState title="钱包加载失败" message={failure} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-card bg-gradient-to-br from-brand-500 to-brand-600 p-5 text-white shadow-float">
              <p className="text-xs opacity-80">可用余额</p>
              <p className="mt-2 text-3xl font-semibold tabular-nums">
                <Money value={wallet?.available} size="xl" bare />
              </p>
              <p className="mt-2 text-[11px] opacity-70">可直接用于发布任务</p>
            </div>
            <div className="rounded-card bg-white p-5 shadow-card ring-1 ring-ink-100">
              <p className="text-xs text-ink-400">冻结中</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-ink-900">
                <Money value={wallet?.frozen} size="lg" bare />
              </p>
              <p className="mt-2 text-[11px] text-ink-400">
                已选定订单待验收，暂不可用
              </p>
            </div>
            <div className="rounded-card bg-white p-5 shadow-card ring-1 ring-ink-100">
              <p className="text-xs text-ink-400">累计收入</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-success">
                <Money value={wallet?.total_income} size="lg" bare />
              </p>
              <p className="mt-2 text-[11px] text-ink-400">所有已完成订单结算</p>
            </div>
          </div>

          <section className="rounded-card bg-white shadow-card ring-1 ring-ink-100">
            <header className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
              <h2 className="text-sm font-semibold text-ink-900">资金流水</h2>
              <span className="text-xs text-ink-400">共 {total} 条</span>
            </header>

            {(flows?.items ?? []).length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title="还没有资金流水"
                  description="发布任务会冻结赏金，完成验收后会生成结算流水。"
                />
              </div>
            ) : (
              <ul className="divide-y divide-ink-100">
                {(flows?.items ?? []).map((flow) => {
                  const label =
                    FUND_FLOW_TYPE[flow.type as FundFlowType] ?? flow.type;
                  const isIncome = ['SETTLE', 'REFUND', 'RECHARGE'].includes(flow.type);
                  return (
                    <li key={flow.id} className="flex items-center gap-3 px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs',
                          isIncome
                            ? 'bg-success/10 text-success'
                            : 'bg-ink-100 text-ink-500',
                        )}
                        aria-hidden
                      >
                        {isIncome ? '收' : '支'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink-800">
                          {label}
                          {flow.order_id ? (
                            <Link
                              href={`/orders/${flow.order_id}`}
                              className="ml-2 text-xs font-normal text-brand-600 underline"
                            >
                              订单 #{flow.order_id}
                            </Link>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-400">
                          <Time value={flow.created_at} mode="datetime" />
                          {flow.remark ? ` · ${flow.remark}` : ''}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p
                          className={cn(
                            'text-sm font-semibold tabular-nums',
                            isIncome ? 'text-success' : 'text-ink-800',
                          )}
                        >
                          {isIncome ? '+' : '-'}
                          <Money value={flow.amount} size="sm" bare />
                        </p>
                        <p className="text-[11px] text-ink-400">
                          余额 <Money value={flow.balance_after} size="sm" bare />
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {totalPages > 1 ? (
              <nav className="flex items-center justify-between border-t border-ink-100 px-4 py-3">
                <Link
                  href={`/wallet?page=${Math.max(1, page - 1)}`}
                  aria-disabled={page <= 1}
                  className={cn(
                    'text-sm',
                    page <= 1
                      ? 'pointer-events-none text-ink-300'
                      : 'text-brand-600 hover:underline',
                  )}
                >
                  上一页
                </Link>
                <span className="text-xs text-ink-400">
                  第 {page} / {totalPages} 页
                </span>
                <Link
                  href={`/wallet?page=${Math.min(totalPages, page + 1)}`}
                  aria-disabled={page >= totalPages}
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
          </section>
        </>
      )}
    </div>
  );
}
