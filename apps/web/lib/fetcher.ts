/**
 * 浏览器侧 HTTP 唯一出口（《技术要求》3.4）。
 *
 * 规则：
 *   1) 页面/组件不得直接 `fetch`，一律 `import { api } from '@/lib/fetcher'`；
 *   2) 统一解包 `{ code, msg, data }`，把业务错误码与提示原样抛给上层；
 *   3) 401 统一跳登录（保留 `next` 回跳参数）；
 *   4) traceId 从响应头 `X-Trace-Id` 取值，附在错误上便于排查。
 */
import type { ApiEnvelope, ErrorCode, ValidationItem } from '@/types/api';

export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly traceId: string | null;
  /** 422 的字段级错误，表单用来回填 */
  readonly fields: ValidationItem[] | null;

  constructor(params: {
    code: ErrorCode;
    message: string;
    status: number;
    traceId?: string | null;
    fields?: ValidationItem[] | null;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.code = params.code;
    this.status = params.status;
    this.traceId = params.traceId ?? null;
    this.fields = params.fields ?? null;
  }

  /** 表单可直接逐条展示 */
  get fieldMessages(): Array<{ field: string; message: string }> {
    return (this.fields ?? []).map((item) => ({
      field: item.loc.filter((part) => part !== 'body').join('.'),
      message: item.msg,
    }));
  }
}

interface FastApiValidationBody {
  detail?: ValidationItem[] | string;
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  /** JSON 体；FormData 请用 `api.upload` */
  body?: unknown;
  /** 401 时是否跳登录，默认 true */
  redirectOn401?: boolean;
}

const API_PREFIX = '/api';

function readTraceId(res: Response): string | null {
  return res.headers.get('x-trace-id') ?? res.headers.get('x-request-id') ?? null;
}

function gotoLogin(): void {
  if (typeof window === 'undefined') return;
  const next = window.location.pathname + window.location.search;
  if (window.location.pathname === '/login') return;
  window.location.assign(`/login?next=${encodeURIComponent(next)}`);
}

async function toApiError(res: Response): Promise<ApiError> {
  const traceId = readTraceId(res);
  const status = res.status;
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  const envelope = body as Partial<ApiEnvelope<unknown>> | null;
  if (envelope && typeof envelope.code === 'string' && typeof envelope.msg === 'string') {
    return new ApiError({
      code: envelope.code as ErrorCode,
      message: envelope.msg,
      status,
      traceId,
    });
  }

  const validation = body as FastApiValidationBody | null;
  if (Array.isArray(validation?.detail)) {
    const first = validation.detail[0]?.msg;
    return new ApiError({
      code: 'VALIDATION_FAILED',
      message: first ? `参数有误：${first}` : '参数有误，请检查填写内容',
      status,
      traceId,
      fields: validation.detail,
    });
  }

  const fallback: Record<number, { code: ErrorCode; message: string }> = {
    400: { code: 'BAD_REQUEST', message: '请求参数不合法' },
    401: { code: 'UNAUTHORIZED', message: '登录已过期，请重新登录' },
    403: { code: 'FORBIDDEN', message: '没有权限执行该操作' },
    404: { code: 'NOT_FOUND', message: '请求的内容不存在' },
    409: { code: 'CONFLICT', message: '当前状态不允许该操作' },
    413: { code: 'BAD_REQUEST', message: '上传文件过大' },
    429: { code: 'TOO_MANY_REQUESTS', message: '操作太频繁，请稍后再试' },
    500: { code: 'INTERNAL_ERROR', message: '服务异常，请稍后重试' },
    503: { code: 'SERVICE_UNAVAILABLE', message: '服务暂不可用，请稍后重试' },
  };
  const mapped = fallback[status] ?? { code: 'INTERNAL_ERROR' as ErrorCode, message: `请求失败（${status}）` };
  return new ApiError({ ...mapped, status, traceId });
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, redirectOn401 = true, headers, ...rest } = options;
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;

  const res = await fetch(`${API_PREFIX}${path}`, {
    ...rest,
    headers: {
      ...(isForm ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: isForm ? (body as FormData) : body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin',
    cache: 'no-store',
  });

  if (!res.ok) {
    const error = await toApiError(res);
    if (error.status === 401 && redirectOn401) gotoLogin();
    throw error;
  }

  if (res.status === 204) return undefined as T;

  const payload = (await res.json()) as ApiEnvelope<T>;
  if (payload.code !== 'OK') {
    const error = new ApiError({
      code: payload.code,
      message: payload.msg,
      status: res.status,
      traceId: readTraceId(res),
    });
    if (error.status === 401 && redirectOn401) gotoLogin();
    throw error;
  }
  return payload.data;
}

export const api = {
  get<T>(path: string, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'GET' });
  },
  post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'POST', body });
  },
  patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'PATCH', body });
  },
  put<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'PUT', body });
  },
  del<T>(path: string, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'DELETE' });
  },
  upload<T>(path: string, form: FormData, options?: RequestOptions): Promise<T> {
    return request<T>(path, { ...options, method: 'POST', body: form });
  },
};

/** 把任意异常收敛成用户可读文案 */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) {
    if (error.name === 'AbortError') return '请求已取消';
    return error.message || '网络异常，请稍后重试';
  }
  return '未知错误';
}
