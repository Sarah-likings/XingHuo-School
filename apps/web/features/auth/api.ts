import { api } from '@/lib/fetcher';
import type { User } from '@/types/api';

export interface RegisterPayload {
  account: string;
  password: string;
  nickname: string;
}

export interface LoginPayload {
  account: string;
  password: string;
}

export interface LoginResult {
  user: User;
}

/** 注册即登录（后端 register 会直接下发 Cookie） */
export function register(payload: RegisterPayload): Promise<LoginResult> {
  return api
    .post<User>('/auth/register', {
      student_no: payload.account,
      name: payload.nickname,
      password: payload.password,
    })
    .then((user) => ({ user }));
}

export function login(payload: LoginPayload): Promise<LoginResult> {
  return api
    .post<User>('/auth/login', { student_no: payload.account, password: payload.password })
    .then((user) => ({ user }));
}

/** 当前登录用户（Cookie 失效时抛 401，由 fetcher 统一跳登录） */
export function fetchMe(redirectOn401 = false): Promise<User> {
  return api.get<User>('/auth/me', { redirectOn401 });
}
