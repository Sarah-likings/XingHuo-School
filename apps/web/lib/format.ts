/**
 * 金额 / 时间格式化。
 *
 * 金额一律走 `formatMoney`（<Money> 组件内部使用），页面里不要再写 `toFixed(2)`；
 * 时间统一按 Asia/Shanghai 渲染，避免服务端与浏览器时区不同导致水合不一致。
 */
import type { ISODateTime, MoneyValue } from '@/types/api';

const MONEY_FALLBACK = '—';

/** 后端用字符串传小数，前端只做展示，不做浮点运算 */
export function toAmount(value: MoneyValue | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

/** `12.5` → `12.50`；`1200` → `1,200.00` */
export function formatMoney(value: MoneyValue | null | undefined, withSymbol = true): string {
  const n = toAmount(value);
  if (n === null) return MONEY_FALLBACK;
  const text = n.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return withSymbol ? `¥${text}` : text;
}

/** 不带小数的紧凑金额，用于卡片角标等空间紧张处（`¥1200`） */
export function formatMoneyCompact(value: MoneyValue | null | undefined): string {
  const n = toAmount(value);
  if (n === null) return MONEY_FALLBACK;
  const rounded = Math.round(n * 100) / 100;
  const text = Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(2).replace(/0$/, '');
  return `¥${text}`;
}

const DATE_TIME = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const DATE_ONLY = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const TIME_ONLY = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** `2026-11-30T10:23:00+08:00` → `2026/11/30 10:23` */
export function formatDateTime(value: ISODateTime | null | undefined): string {
  if (!value) return MONEY_FALLBACK;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return MONEY_FALLBACK;
  return DATE_TIME.format(d).replace(/\//g, '/');
}

export function formatDate(value: ISODateTime | null | undefined): string {
  if (!value) return MONEY_FALLBACK;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return MONEY_FALLBACK;
  return DATE_ONLY.format(d);
}

export function formatTime(value: ISODateTime | null | undefined): string {
  if (!value) return MONEY_FALLBACK;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return MONEY_FALLBACK;
  return TIME_ONLY.format(d);
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * 相对时间：`刚刚` / `12 分钟前` / `3 小时前` / `昨天 10:23` / `11-30 10:23`。
 * 必须在客户端调用（服务端渲染时输出绝对时间）。
 */
export function formatRelative(value: ISODateTime | null | undefined, now = Date.now()): string {
  if (!value) return MONEY_FALLBACK;
  const t = new Date(value).getTime();
  if (Number.isNaN(t)) return MONEY_FALLBACK;
  const diff = now - t;
  if (diff < 0) return '即将';
  if (diff < MINUTE) return '刚刚';
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)} 分钟前`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)} 小时前`;
  if (diff < 2 * DAY) return `昨天 ${formatTime(value)}`;
  return formatDateTime(value).replace(/^\d{4}\//, '');
}

/** 距今还有多久：`已超时` / `还剩 5 小时 12 分` / `还剩 3 天` */
export function formatRemaining(value: ISODateTime | null | undefined, now = Date.now()): string {
  if (!value) return '不限时';
  const t = new Date(value).getTime();
  if (Number.isNaN(t)) return '不限时';
  const diff = t - now;
  if (diff <= 0) return '已超时';
  if (diff < HOUR) return `还剩 ${Math.max(1, Math.floor(diff / MINUTE))} 分钟`;
  if (diff < DAY) {
    const h = Math.floor(diff / HOUR);
    const m = Math.floor((diff % HOUR) / MINUTE);
    return `还剩 ${h} 小时${m > 0 ? ` ${m} 分` : ''}`;
  }
  return `还剩 ${Math.floor(diff / DAY)} 天`;
}

/** 手机号 / 学号脱敏：`3240111**` */
export function maskTail(value: string | null | undefined, keep = 6): string {
  if (!value) return MONEY_FALLBACK;
  if (value.length <= keep) return value;
  return `${value.slice(0, keep)}${'*'.repeat(value.length - keep)}`;
}

/** 超过 n 个字符截断并加省略号 */
export function truncate(value: string, n: number): string {
  return value.length > n ? `${value.slice(0, n)}…` : value;
}
