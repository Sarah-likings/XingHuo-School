'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { TASK_CATEGORY } from '@/lib/constants';
import { cn } from '@/lib/cn';
import type { TaskCategory } from '@/types/api';

const CATEGORIES = Object.entries(TASK_CATEGORY) as Array<[TaskCategory, { label: string; emoji: string }]>;

/**
 * 大厅筛选条：状态全部放 URL（《技术要求》3.5），刷新/分享都能复现。
 * 提交用 `router.replace` + transition，保持 Server Component 重新取数。
 */
export function TaskFilters({
  category,
  minReward,
  maxReward,
}: {
  category?: string;
  minReward?: string;
  maxReward?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const push = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(patch).forEach(([key, value]) => {
      if (value === null || value === '') next.delete(key);
      else next.set(key, value);
    });
    next.delete('page');
    const query = next.toString();
    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname);
    });
  };

  return (
    <div className={cn('mb-4 space-y-3', pending && 'opacity-60 transition-opacity')}>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        <button
          type="button"
          onClick={() => push({ category: null })}
          className={cn(
            'shrink-0 rounded-full px-3 text-sm font-medium ring-1 ring-inset transition-colors',
            !category ? 'bg-brand-500 text-white ring-brand-500' : 'bg-white text-ink-600 ring-ink-200',
          )}
        >
          全部
        </button>
        {CATEGORIES.map(([value, meta]) => (
          <button
            key={value}
            type="button"
            onClick={() => push({ category: value })}
            className={cn(
              'shrink-0 rounded-full px-3 text-sm font-medium ring-1 ring-inset transition-colors',
              category === value
                ? 'bg-brand-500 text-white ring-brand-500'
                : 'bg-white text-ink-600 ring-ink-200',
            )}
          >
            <span aria-hidden className="mr-1">
              {meta.emoji}
            </span>
            {meta.label}
          </button>
        ))}
      </div>

      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          push({
            min_reward: String(form.get('min_reward') ?? ''),
            max_reward: String(form.get('max_reward') ?? ''),
          });
        }}
      >
        <label className="flex-1">
          <span className="mb-1 block text-xs text-ink-500">赏金下限</span>
          <Input
            name="min_reward"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            defaultValue={minReward ?? ''}
            placeholder="0"
            className="h-9 text-sm"
          />
        </label>
        <label className="flex-1">
          <span className="mb-1 block text-xs text-ink-500">赏金上限</span>
          <Input
            name="max_reward"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            defaultValue={maxReward ?? ''}
            placeholder="500"
            className="h-9 text-sm"
          />
        </label>
        <Button type="submit" variant="secondary" size="sm" className="h-9">
          筛选
        </Button>
        {minReward || maxReward ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9"
            onClick={() => push({ min_reward: null, max_reward: null })}
          >
            清空
          </Button>
        ) : null}
      </form>
    </div>
  );
}
