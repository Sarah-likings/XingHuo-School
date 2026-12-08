/**
 * 服务端会话读取：只给 RSC / layout 用，客户端一律走 `useSessionStore`。
 * 未登录返回 null（401 视为未登录，其余异常也降级为未登录，避免整页 500）。
 */
import { ApiError } from './fetcher';
import { serverApi } from './server-api';
import type { User } from '@/types/api';

export async function getSessionUser(): Promise<User | null> {
  try {
    return await serverApi.get<User>('/auth/me');
  } catch (error) {
    if (error instanceof ApiError) return null;
    return null;
  }
}

export async function requireSessionUser(nextPath?: string): Promise<User> {
  const user = await getSessionUser();
  if (user) return user;
  const { redirect } = await import('next/navigation');
  redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login');
  throw new Error('unreachable: redirect 之后不会执行到这里');
}
