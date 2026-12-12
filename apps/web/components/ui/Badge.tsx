import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

export interface BadgeProps {
  children: ReactNode;
  /** 直接传 Tailwind 类（如状态色），与 constants 中的 className 配合 */
  className?: string;
  size?: 'sm' | 'md';
  /** 左侧小圆点 */
  dot?: boolean;
  title?: string;
}

export function Badge({ children, className, size = 'sm', dot = false, title }: BadgeProps) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-medium ring-1 ring-inset',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm',
        !className && 'bg-ink-100 text-ink-700 ring-ink-200',
        className,
      )}
    >
      {dot ? <span aria-hidden className="size-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}
