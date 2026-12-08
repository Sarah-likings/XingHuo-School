import { AppShell } from '@/components/business/AppShell';
import { requireSessionUser } from '@/lib/session';

/** 登录后所有页面共用外壳；未登录直接跳登录页 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSessionUser();
  return <AppShell user={user}>{children}</AppShell>;
}
