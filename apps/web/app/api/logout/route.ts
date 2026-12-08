import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * 退出登录：清除 httpOnly Cookie 后回登录页。
 *
 * 浏览器侧无法删除 httpOnly Cookie，所以必须走服务端 Route Handler。
 * 注意：本文件优先级高于 next.config.mjs 里 `/api/:path*` 的反向代理。
 */
export async function POST(request: NextRequest) {
  const url = new URL('/login', request.url);
  const response = NextResponse.redirect(url, { status: 303 });
  response.cookies.set('access_token', '', {
    path: '/',
    maxAge: 0,
    httpOnly: true,
    sameSite: 'lax',
  });
  return response;
}
