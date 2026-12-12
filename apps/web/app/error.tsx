'use client';

import { useEffect } from 'react';

import { Button } from '@/components/ui/Button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // 生产环境可在此接入前端错误上报
    console.error('[app-error]', error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <span aria-hidden className="text-4xl">
        ⚠️
      </span>
      <h1 className="text-lg font-semibold text-ink-900">页面出了点问题</h1>
      <p className="text-sm leading-relaxed text-ink-500">
        {error.message || '未知错误'}，可以重试；若持续出现请把错误编号
        {error.digest ? `（${error.digest}）` : ''} 反馈给管理员。
      </p>
      <div className="flex gap-2">
        <Button onClick={() => reset()}>重试</Button>
        <Button variant="secondary" onClick={() => window.location.assign('/tasks')}>
          回任务大厅
        </Button>
      </div>
    </main>
  );
}
