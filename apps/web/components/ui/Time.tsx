'use client';

import { useEffect, useState } from 'react';

import { formatDate, formatDateTime, formatRelative, formatRemaining, formatTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { ISODateTime } from '@/types/api';

type Mode = 'datetime' | 'date' | 'time' | 'relative' | 'remaining';

export interface TimeProps {
  value: ISODateTime | null | undefined;
  mode?: Mode;
  className?: string;
  /** 悬停时显示的完整时间（默认显示） */
  titleFull?: boolean;
}

/**
 * 全站唯一的时间展示组件（《技术要求》3.3）。
 *
 * `relative` / `remaining` 依赖当前时间，服务端渲染先输出绝对时间，
 * 挂载后再切成相对时间，避免水合不一致（SSR 与客户端文案不同）。
 */
export function Time({ value, mode = 'datetime', className, titleFull = true }: TimeProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const text = (() => {
    if (mode === 'date') return formatDate(value);
    if (mode === 'time') return formatTime(value);
    if (mode === 'relative') return mounted ? formatRelative(value) : formatDateTime(value);
    if (mode === 'remaining') return mounted ? formatRemaining(value) : formatDateTime(value);
    return formatDateTime(value);
  })();

  return (
    <time
      className={cn('tabular-nums text-ink-500', className)}
      dateTime={value ?? undefined}
      title={titleFull ? formatDateTime(value) : undefined}
    >
      {text}
    </time>
  );
}
