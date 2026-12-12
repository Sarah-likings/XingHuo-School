'use client';

import type { ReactNode } from 'react';

import { Button } from './Button';
import { cn } from '@/lib/cn';

/** 骨架块，列表首屏用 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('animate-pulse rounded-lg bg-ink-100', className)}
    />
  );
}

/** 列表/详情的加载态：3 条卡片骨架 */
export function LoadingState({ rows = 3, label = '加载中…' }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="rounded-card bg-white p-4 shadow-card ring-1 ring-ink-200/60">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="mt-3 h-3 w-2/3" />
          <Skeleton className="mt-3 h-3 w-1/4" />
        </div>
      ))}
    </div>
  );
}

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <div className="rounded-card bg-white px-6 py-12 text-center shadow-card ring-1 ring-ink-200/60">
      <div aria-hidden className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-ink-100 text-xl">
        {icon ?? '🍃'}
      </div>
      <h3 className="text-base font-semibold text-ink-800">{title}</h3>
      {description ? <p className="mt-1 text-sm text-ink-500">{description}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  /** 可重试时展示按钮 */
  onRetry?: () => void;
  retryLabel?: string;
  action?: ReactNode;
}

export function ErrorState({
  title = '出错了',
  message,
  onRetry,
  retryLabel = '重试',
  action,
}: ErrorStateProps) {
  return (
    <div role="alert" className="rounded-card bg-white px-6 py-10 text-center shadow-card ring-1 ring-danger/20">
      <div aria-hidden className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-danger/10 text-xl">
        ⚠️
      </div>
      <h3 className="text-base font-semibold text-ink-800">{title}</h3>
      <p className="mt-1 text-sm text-ink-500">{message}</p>
      {onRetry || action ? (
        <div className="mt-4 flex justify-center gap-2">
          {onRetry ? (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              {retryLabel}
            </Button>
          ) : null}
          {action}
        </div>
      ) : null}
    </div>
  );
}

export interface PermissionStateProps {
  title?: string;
  message: string;
  action?: ReactNode;
}

/** 无权限（403）专用，避免和「出错了」混淆 */
export function PermissionState({
  title = '没有访问权限',
  message,
  action,
}: PermissionStateProps) {
  return (
    <div className="rounded-card bg-white px-6 py-10 text-center shadow-card ring-1 ring-ink-200/60">
      <div aria-hidden className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-ink-100 text-xl">
        🔒
      </div>
      <h3 className="text-base font-semibold text-ink-800">{title}</h3>
      <p className="mt-1 text-sm text-ink-500">{message}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}
