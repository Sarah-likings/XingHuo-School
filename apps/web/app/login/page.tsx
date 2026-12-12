import Link from 'next/link';
import { redirect } from 'next/navigation';

import { LoginForm } from '@/features/auth/LoginForm';
import { getSessionUser } from '@/lib/session';

export const metadata = { title: '登录' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: { next?: string };
}) {
  const user = await getSessionUser();
  if (user) redirect('/tasks');

  const nextPath = searchParams.next && searchParams.next.startsWith('/') ? searchParams.next : '/tasks';

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div aria-hidden className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-brand-500 text-2xl shadow-float">
            🔥
          </div>
          <h1 className="text-2xl font-semibold text-ink-900">星火校园</h1>
          <p className="mt-1 text-sm text-ink-500">校内实名互助 · 平台担保交易</p>
        </div>

        <div className="rounded-card bg-white p-5 shadow-card ring-1 ring-ink-200/60">
          <LoginForm nextPath={nextPath} />
        </div>

        <p className="mt-4 text-center text-sm text-ink-500">
          还没有账号？
          <Link href="/register" className="ml-1 font-medium text-brand-600 hover:text-brand-700">
            立即注册
          </Link>
        </p>
      </div>
    </main>
  );
}
