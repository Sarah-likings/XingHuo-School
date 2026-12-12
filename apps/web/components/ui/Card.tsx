import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface CardProps {
  children: ReactNode;
  /** 标题区（左） */
  title?: ReactNode;
  /** 标题右侧操作区 */
  actions?: ReactNode;
  /** 标题下方的说明 */
  description?: ReactNode;
  /** 底部固定区（如提交按钮） */
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** 去掉内边距（列表/表格类内容自己控制） */
  flush?: boolean;
}

export function Card({
  children,
  title,
  actions,
  description,
  footer,
  className,
  bodyClassName,
  flush = false,
}: CardProps) {
  return (
    <section
      className={cn(
        'rounded-card bg-white shadow-card ring-1 ring-ink-200/60',
        className,
      )}
    >
      {title || actions || description ? (
        <header className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5">
          <div className="min-w-0">
            {title ? <h2 className="truncate text-base font-semibold text-ink-900">{title}</h2> : null}
            {description ? <p className="mt-1 text-sm text-ink-500">{description}</p> : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </header>
      ) : null}

      <div className={cn(flush ? '' : 'px-4 py-4 sm:px-5', bodyClassName)}>{children}</div>

      {footer ? (
        <footer className="border-t border-ink-100 px-4 py-3 sm:px-5">{footer}</footer>
      ) : null}
    </section>
  );
}
