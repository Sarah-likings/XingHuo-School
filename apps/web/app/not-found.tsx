import Link from 'next/link';

import { Button } from '@/components/ui/Button';

export const metadata = { title: '页面不存在' };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <span aria-hidden className="text-4xl">
        🧭
      </span>
      <h1 className="text-lg font-semibold text-ink-900">找不到这个页面</h1>
      <p className="text-sm leading-relaxed text-ink-500">
        链接可能已失效，或者对应的任务/订单已经关闭。
      </p>
      <div className="flex gap-2">
        <Link href="/tasks">
          <Button>去任务大厅</Button>
        </Link>
        <Link href="/orders">
          <Button variant="secondary">我的订单</Button>
        </Link>
      </div>
    </main>
  );
}
