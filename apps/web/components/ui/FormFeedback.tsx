import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

/**
 * 表单级反馈：字段错误汇总 / 提交成功提示 / 顶部警示。
 *
 * 与 `Feedback.tsx`（页面级状态：加载、空、错误、无权限）分工不同：
 * 这里只负责「表单这一次提交」的反馈，位置贴着提交按钮。
 */
export function FormError({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-lg bg-danger/10 px-3 py-2 text-xs leading-relaxed text-danger ring-1 ring-inset ring-danger/20"
    >
      {children}
    </p>
  );
}

export function FormSuccess({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      className="rounded-lg bg-success/10 px-3 py-2 text-xs leading-relaxed text-success ring-1 ring-inset ring-success/20"
    >
      {children}
    </p>
  );
}

export function FormHint({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-xs leading-relaxed text-ink-400', className)}>{children}</p>;
}
