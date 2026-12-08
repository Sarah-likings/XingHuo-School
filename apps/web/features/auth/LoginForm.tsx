'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Button } from '@/components/ui/Button';
import { FormField, Input } from '@/components/ui/Field';
import { login } from '@/features/auth/api';
import { loginSchema, type LoginForm as LoginFormValues } from '@/features/auth/schema';
import { ApiError, errorMessage } from '@/lib/fetcher';
import { toast, useSessionStore } from '@/lib/store';

export function LoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const setUser = useSessionStore((state) => state.setUser);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { account: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitting(true);
    setFormError(null);
    try {
      const result = await login(values);
      setUser(result.user);
      toast('登录成功', 'success');
      router.replace(nextPath);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.fields) {
        error.fields.forEach((item) => {
          const field = item.loc.filter((part) => part !== 'body').join('.') as keyof LoginFormValues;
          if (field) setError(field, { message: item.msg });
        });
      }
      setFormError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <FormField label="账号" htmlFor="account" required error={errors.account?.message}>
        <Input
          id="account"
          autoComplete="username"
          placeholder="学号或自定义账号"
          invalid={Boolean(errors.account)}
          {...register('account')}
        />
      </FormField>

      <FormField label="密码" htmlFor="password" required error={errors.password?.message}>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          placeholder="请输入密码"
          invalid={Boolean(errors.password)}
          {...register('password')}
        />
      </FormField>

      {formError ? (
        <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
          {formError}
        </p>
      ) : null}

      <Button type="submit" block loading={submitting} size="lg">
        {submitting ? '登录中…' : '登录'}
      </Button>
    </form>
  );
}
