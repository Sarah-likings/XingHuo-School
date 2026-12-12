'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Button } from '@/components/ui/Button';
import { FormField, Input } from '@/components/ui/Field';
import { register as registerAccount } from '@/features/auth/api';
import { registerSchema, type RegisterForm as RegisterFormValues } from '@/features/auth/schema';
import { ApiError, errorMessage } from '@/lib/fetcher';
import { toast, useSessionStore } from '@/lib/store';

export function RegisterForm() {
  const router = useRouter();
  const setUser = useSessionStore((state) => state.setUser);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { account: '', nickname: '', password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitting(true);
    setFormError(null);
    try {
      const result = await registerAccount({
        account: values.account,
        password: values.password,
        nickname: values.nickname,
      });
      setUser(result.user);
      toast('注册成功，先去完成校园认证吧', 'success');
      router.replace('/verify');
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.fields) {
        error.fields.forEach((item) => {
          const field = item.loc.filter((part) => part !== 'body').join('.') as keyof RegisterFormValues;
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
      <FormField label="账号" htmlFor="account" required hint="4–20 位字母、数字或下划线" error={errors.account?.message}>
        <Input id="account" autoComplete="username" placeholder="例如 32401113" invalid={Boolean(errors.account)} {...register('account')} />
      </FormField>

      <FormField label="昵称" htmlFor="nickname" required hint="2–16 个字，展示给其他同学" error={errors.nickname?.message}>
        <Input id="nickname" placeholder="例如 小吕" invalid={Boolean(errors.nickname)} {...register('nickname')} />
      </FormField>

      <FormField label="密码" htmlFor="password" required hint="6–32 位" error={errors.password?.message}>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          placeholder="设置登录密码"
          invalid={Boolean(errors.password)}
          {...register('password')}
        />
      </FormField>

      <FormField label="确认密码" htmlFor="confirmPassword" required error={errors.confirmPassword?.message}>
        <Input
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          placeholder="再输入一次"
          invalid={Boolean(errors.confirmPassword)}
          {...register('confirmPassword')}
        />
      </FormField>

      {formError ? (
        <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
          {formError}
        </p>
      ) : null}

      <Button type="submit" block loading={submitting} size="lg">
        {submitting ? '注册中…' : '注册并登录'}
      </Button>
    </form>
  );
}
