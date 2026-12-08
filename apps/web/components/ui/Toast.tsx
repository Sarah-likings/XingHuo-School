'use client';

import { useEffect } from 'react';

import { cn } from '@/lib/cn';
import { useToastStore } from '@/lib/store';

const TONE: Record<string, { className: string; icon: string }> = {
  success: { className: 'bg-state-completed/10 text-state-completed ring-state-completed/25', icon: '✅' },
  error: { className: 'bg-danger/10 text-danger ring-danger/25', icon: '⚠️' },
  info: { className: 'bg-ink-100 text-ink-700 ring-ink-200', icon: 'ℹ️' },
};

function ToastRow({ id, tone, message, duration }: { id: string; tone: string; message: string; duration?: number }) {
  const dismiss = useToastStore((state) => state.dismiss);

  useEffect(() => {
    const timer = setTimeout(() => dismiss(id), duration ?? 3000);
    return () => clearTimeout(timer);
  }, [dismiss, duration, id]);

  const meta = TONE[tone] ?? TONE.info;

  return (
    <div
      role="status"
      className={cn(
        'pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-xl px-4 py-3 text-sm shadow-float ring-1 ring-inset animate-slide-up',
        meta?.className,
      )}
    >
      <span aria-hidden className="mt-0.5">
        {meta?.icon}
      </span>
      <p className="flex-1 leading-snug">{message}</p>
      <button
        type="button"
        onClick={() => dismiss(id)}
        aria-label="关闭提示"
        className="-mr-1 rounded p-1 text-current/70 hover:bg-black/5"
      >
        ✕
      </button>
    </div>
  );
}

/** 全局 Toast 容器，挂在根 layout 一次即可 */
export function Toaster() {
  const items = useToastStore((state) => state.items);

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4 sm:bottom-6"
    >
      {items.map((item) => (
        <ToastRow key={item.id} {...item} />
      ))}
    </div>
  );
}
