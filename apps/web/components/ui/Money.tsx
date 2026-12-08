import { formatMoney, formatMoneyCompact, toAmount } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { MoneyValue } from '@/types/api';

type Size = 'sm' | 'md' | 'lg' | 'xl';

const SIZES: Record<Size, string> = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-xl',
  xl: 'text-3xl',
};

export interface MoneyProps {
  value: MoneyValue | null | undefined;
  size?: Size;
  /** 金额本身用 tabular-nums 对齐 */
  className?: string;
  /** 不显示 ¥ */
  bare?: boolean;
  /** 紧凑格式（整数不带 .00），用于徽标/角标 */
  compact?: boolean;
  /** 附加说明，如「已冻结」 */
  suffix?: string;
}

/**
 * 全站唯一的金额展示组件（《技术要求》3.3）。
 * 金额是字符串类型，展示层只做格式化，绝不做四则运算。
 */
export function Money({ value, size = 'md', className, bare = false, compact = false, suffix }: MoneyProps) {
  const amount = toAmount(value);
  const text = compact ? formatMoneyCompact(value) : formatMoney(value, !bare);
  const isZero = amount === 0;
  return (
    <span
      className={cn(
        'font-semibold tabular-nums tracking-tight',
        isZero ? 'text-ink-400' : 'text-brand-600',
        SIZES[size],
        className,
      )}
      title={amount === null ? '暂无金额' : `¥${amount.toFixed(2)}`}
    >
      {text}
      {suffix ? <span className="ml-1 text-xs font-normal text-ink-500">{suffix}</span> : null}
    </span>
  );
}
