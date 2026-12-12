/**
 * 服务端（RSC / Route 层）取数唯一出口。
 *
 * 与浏览器侧 `lib/fetcher.ts` 的区别：
 *   - 必须用绝对地址（Node 环境没有当前 origin），故走 `API_BASE_URL`；
 *   - 必须手动把浏览器 Cookie 透传给后端，否则后端认不出登录态；
 *   - 缓存策略由调用方显式声明：大厅 `revalidate: 30`，钱包/订单详情 `no-store`。
 */
import { cookies } from 'next/headers';

import { ApiError } from './fetcher';
import type { ApiEnvelope, ErrorCode } from '@/types/api';

const BASE_URL = (process.env.API_BASE_URL ?? 'http://localhost:8000').replace(/\/$/, '');

export interface ServerGetOptions {
  /** 秒；0 表示不缓存（等价 no-store） */
  revalidate?: number;
  tags?: string[];
}

async function serverRequest<T>(path: string, options: ServerGetOptions = {}): Promise<T> {
  const cookieHeader = cookies()
    .getAll()
    .map((item) => `${item.name}=${item.value}`)
    .join('; ');

  const revalidate = options.revalidate ?? 0;
  const res = await fetch(`${BASE_URL}/api${path}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(cookieHeader ? { cookie: cookieHeader } : {}),
    },
    cache: revalidate > 0 ? undefined : 'no-store',
    ...(revalidate > 0 ? { next: { revalidate, tags: options.tags } } : {}),
  });

  if (!res.ok) {
    let code: ErrorCode = 'INTERNAL_ERROR';
    let message = `请求失败（${res.status}）`;
    try {
      const body = (await res.json()) as Partial<ApiEnvelope<unknown>>;
      if (typeof body.code === 'string' && typeof body.msg === 'string') {
        code = body.code as ErrorCode;
        message = body.msg;
      }
    } catch {
      /* 保持默认文案 */
    }
    throw new ApiError({ code, message, status: res.status });
  }

  const payload = (await res.json()) as ApiEnvelope<T>;
  if (payload.code !== 'OK') {
    throw new ApiError({ code: payload.code, message: payload.msg, status: res.status });
  }
  return payload.data;
}

export const serverApi = {
  get: serverRequest,
};
