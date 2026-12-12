/**
 * 全局客户端状态（Zustand）。
 *
 * 只放「会话级」状态：当前用户、未读总数、Toast。
 * 服务端数据一律不进 store（避免缓存两份真相），列表/详情用 RSC + 重新取数。
 */
import { create } from 'zustand';

import type { User } from '@/types/api';

interface SessionState {
  user: User | null;
  unreadTotal: number;
  hydrated: boolean;
  setUser: (user: User | null) => void;
  patchUser: (patch: Partial<User>) => void;
  setUnreadTotal: (n: number) => void;
  bumpUnread: (delta: number) => void;
  markHydrated: () => void;
  reset: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  user: null,
  unreadTotal: 0,
  hydrated: false,
  setUser: (user) => set({ user }),
  patchUser: (patch) =>
    set((state) => (state.user ? { user: { ...state.user, ...patch } } : state)),
  setUnreadTotal: (n) => set({ unreadTotal: Math.max(0, n) }),
  bumpUnread: (delta) => set((state) => ({ unreadTotal: Math.max(0, state.unreadTotal + delta) })),
  markHydrated: () => set({ hydrated: true }),
  reset: () => set({ user: null, unreadTotal: 0 }),
}));

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  tone: ToastTone;
  message: string;
  /** 毫秒，默认 3000 */
  duration?: number;
}

interface ToastState {
  items: ToastItem[];
  push: (message: string, tone?: ToastTone, duration?: number) => string;
  dismiss: (id: string) => void;
  clear: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  items: [],
  push: (message, tone = 'info', duration = 3000) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    set((state) => ({ items: [...state.items, { id, tone, message, duration }] }));
    return id;
  },
  dismiss: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
  clear: () => set({ items: [] }),
}));

/** 非组件环境（如 fetcher 回调）发提示 */
export function toast(message: string, tone: ToastTone = 'info'): void {
  useToastStore.getState().push(message, tone);
}
