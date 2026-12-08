import { z } from 'zod';

/** 与后端 `app/schemas/auth.py` 的字段约束保持一致 */
export const accountSchema = z
  .string()
  .trim()
  .min(4, '账号至少 4 位')
  .max(20, '账号最多 20 位')
  .regex(/^[a-zA-Z0-9_]+$/, '只能包含字母、数字和下划线');

export const passwordSchema = z
  .string()
  .min(6, '密码至少 6 位')
  .max(32, '密码最多 32 位');

export const nicknameSchema = z
  .string()
  .trim()
  .min(2, '昵称至少 2 个字')
  .max(16, '昵称最多 16 个字');

export const loginSchema = z.object({
  account: z.string().trim().min(1, '请输入账号'),
  password: z.string().min(1, '请输入密码'),
});

export const registerSchema = z
  .object({
    account: accountSchema,
    nickname: nicknameSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: '两次输入的密码不一致',
  });

export type LoginForm = z.infer<typeof loginSchema>;
export type RegisterForm = z.infer<typeof registerSchema>;
