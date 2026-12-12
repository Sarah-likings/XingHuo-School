'use client';

import { forwardRef } from 'react';
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

import { cn } from '@/lib/cn';

const CONTROL_BASE =
  'w-full rounded-xl bg-white text-[15px] text-ink-900 placeholder:text-ink-400 ' +
  'ring-1 ring-inset ring-ink-200 transition-shadow ' +
  'focus:outline-none focus:ring-2 focus:ring-brand-400 disabled:bg-ink-100 disabled:text-ink-500';

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  /** 字段说明（正常态） */
  hint?: ReactNode;
  /** 校验错误（优先于 hint 展示） */
  error?: string;
  children: ReactNode;
  className?: string;
  /** 右侧计数/补充信息 */
  extra?: ReactNode;
}

/** 统一的「标签 + 控件 + 提示/错误」包装，保证全站表单间距与可访问性一致 */
export function FormField({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  children,
  className,
  extra,
}: FormFieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={htmlFor} className="text-sm font-medium text-ink-700">
          {label}
          {required ? <span className="ml-0.5 text-danger">*</span> : null}
        </label>
        {extra ? <span className="text-xs text-ink-400">{extra}</span> : null}
      </div>
      {children}
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-ink-400">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...rest }, ref) {
    return (
      <input
        ref={ref}
        {...rest}
        aria-invalid={invalid || undefined}
        className={cn(CONTROL_BASE, 'h-11 px-3', invalid && 'ring-danger focus:ring-danger', className)}
      />
    );
  },
);

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ className, invalid, rows = 4, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      {...rest}
      aria-invalid={invalid || undefined}
      className={cn(CONTROL_BASE, 'resize-y px-3 py-2.5 leading-relaxed', invalid && 'ring-danger focus:ring-danger', className)}
    />
  );
});

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }
>(function Select({ className, invalid, children, ...rest }, ref) {
  return (
    <select
      ref={ref}
      {...rest}
      aria-invalid={invalid || undefined}
      className={cn(CONTROL_BASE, 'h-11 px-3 pr-8', invalid && 'ring-danger focus:ring-danger', className)}
    >
      {children}
    </select>
  );
});
