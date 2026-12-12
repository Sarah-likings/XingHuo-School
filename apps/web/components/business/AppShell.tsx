'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';
import { NAV_ITEMS } from '@/lib/constants';
import { useSessionStore } from '@/lib/store';
import type { User } from '@/types/api';

function isActive(pathname: string, href: string): boolean {
  if (href === '/tasks') return pathname === '/tasks' || pathname.startsWith('/tasks/');
  return pathname === href || pathname.startsWith(`${href}/`);
}

export interface AppShellProps {
  user: User;
  children: ReactNode;
}

/**
 * 登录后的应用外壳：顶部品牌栏 + 桌面横向导航 + 移动端底部 Tab。
 * 会话用户由服务端传入并写入 store，客户端组件即可直接读 `useSessionStore`。
 */
export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const setUser = useSessionStore((state) => state.setUser);
  const unreadTotal = useSessionStore((state) => state.unreadTotal);
  const currentUser = useSessionStore((state) => state.user);

  useEffect(() => {
    setUser(user);
  }, [setUser, user]);

  const displayUser = currentUser ?? user;
  const items = displayUser.role === 'admin'
    ? [...NAV_ITEMS, { href: '/admin/verify', label: '审核台', icon: '🛡️' } as const]
    : NAV_ITEMS;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col bg-ink-100">
      <header className="sticky top-0 z-30 border-b border-ink-200/70 bg-ink-100/85 backdrop-blur">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <Link href="/tasks" className="flex items-center gap-2">
            <span aria-hidden className="grid size-8 place-items-center rounded-xl bg-brand-500 text-sm shadow-card">
              🔥
            </span>
            <span className="text-base font-semibold text-ink-900">星火校园</span>
          </Link>

          <nav className="hidden items-center gap-1 sm:flex">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-lg px-3 text-sm font-medium transition-colors',
                  isActive(pathname, item.href)
                    ? 'bg-white text-brand-600 shadow-card'
                    : 'text-ink-600 hover:bg-white/70',
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {displayUser.verified ? null : (
              <Link
                href="/verify"
                className="rounded-full bg-state-assigned/10 px-2.5 py-1 text-xs font-medium text-state-assigned ring-1 ring-inset ring-state-assigned/25"
              >
                未认证
              </Link>
            )}
            <Link
              href="/me"
              className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-sm text-ink-700 shadow-card"
            >
              <span aria-hidden>👤</span>
              <span className="max-w-20 truncate">{displayUser.nickname}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 pb-24 pt-4 sm:pb-8">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-200/70 bg-white/95 backdrop-blur sm:hidden">
        <div className="mx-auto flex max-w-3xl items-stretch justify-between px-2 pb-safe">
          {items.map((item) => {
            const active = isActive(pathname, item.href);
            const showDot = item.href === '/messages' && unreadTotal > 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'relative flex min-h-[3.25rem] flex-1 flex-col items-center justify-center gap-0.5 text-[11px]',
                  active ? 'text-brand-600' : 'text-ink-500',
                )}
              >
                <span aria-hidden className="text-lg leading-none">
                  {item.icon}
                </span>
                {item.label}
                {showDot ? (
                  <span
                    aria-label={`${unreadTotal} 条未读`}
                    className="absolute right-1/2 top-1.5 translate-x-4 rounded-full bg-danger px-1.5 text-[10px] font-semibold leading-4 text-white"
                  >
                    {unreadTotal > 99 ? '99+' : unreadTotal}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
