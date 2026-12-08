'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/Button';
import { FormField, Input, Select, Textarea } from '@/components/ui/Field';
import { aiDraft, createTask } from '@/features/task/api';
import { taskCreateSchema, toISODateTime } from '@/features/task/schema';
import type { TaskCreateForm } from '@/features/task/schema';
import { TASK_CATEGORY } from '@/lib/constants';
import { ApiError, errorMessage } from '@/lib/fetcher';
import { toast } from '@/lib/store';
import type { TaskCategory, User } from '@/types/api';

const CATEGORIES = Object.entries(TASK_CATEGORY) as Array<[TaskCategory, { label: string; emoji: string }]>;

function defaultDeadline(): string {
  // 默认给一个「明天 18:00」，减少必填带来的摩擦
  const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
  date.setHours(18, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function NewTaskForm({ user }: { user: User }) {
  const router = useRouter();
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TaskCreateForm>({
    resolver: zodResolver(taskCreateSchema),
    defaultValues: {
      category: 'EXPRESS',
      title: '',
      description: '',
      reward: '',
      place: '',
      deadline: defaultDeadline(),
    },
  });

  const onSubmit = async (values: TaskCreateForm) => {
    try {
      const task = await createTask({
        category: values.category,
        title: values.title.trim(),
        description: values.description.trim(),
        reward: Number(values.reward).toFixed(2),
        place: values.place.trim(),
        deadline: toISODateTime(values.deadline),
      });
      toast('任务已发布，等待同学申请', 'success');
      router.replace(`/tasks/${task.id}`);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.fields) {
        error.fieldMessages.forEach(({ field, message }) => {
          if (field in taskCreateSchema.shape) {
            setError(field as keyof TaskCreateForm, { message });
          }
        });
        toast(error.message, 'error');
        return;
      }
      toast(errorMessage(error), 'error');
    }
  };

  const handleAiDraft = async () => {
    if (!aiInput.trim()) {
      toast('先用一句话说说你要办的事', 'info');
      return;
    }
    setAiLoading(true);
    try {
      const draft = await aiDraft(aiInput.trim());
      setValue('category', draft.category, { shouldValidate: true });
      setValue('title', draft.title, { shouldValidate: true });
      setValue('description', draft.description, { shouldValidate: true });
      if (draft.reward !== null) setValue('reward', String(draft.reward), { shouldValidate: true });
      if (draft.place) setValue('place', draft.place, { shouldValidate: true });
      if (draft.deadline) {
        const date = new Date(draft.deadline);
        const pad = (n: number) => String(n).padStart(2, '0');
        setValue(
          'deadline',
          `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`,
          { shouldValidate: true },
        );
      }
      toast('已按 AI 草稿填好，记得自己核对一遍', 'success');
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {user.verified ? (
        <div className="rounded-card bg-brand-50 p-3 ring-1 ring-inset ring-brand-200">
          <p className="text-sm font-medium text-brand-800">✨ 让 AI 帮你起个草稿</p>
          <p className="mt-0.5 text-xs text-brand-700">一句话说清楚需求，自动生成标题、描述、赏金建议</p>
          <div className="mt-2 flex gap-2">
            <Input
              value={aiInput}
              onChange={(event) => setAiInput(event.target.value)}
              maxLength={200}
              placeholder="例如：明天中午帮我去菜鸟驿站拿个快递"
              className="h-10"
            />
            <Button type="button" variant="secondary" size="sm" onClick={handleAiDraft} loading={aiLoading}>
              生成
            </Button>
          </div>
        </div>
      ) : null}

      <FormField label="任务分类" htmlFor="category" required error={errors.category?.message}>
        <Select id="category" invalid={Boolean(errors.category)} {...register('category')}>
          {CATEGORIES.map(([value, meta]) => (
            <option key={value} value={value}>
              {meta.emoji} {meta.label}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField
        label="任务标题"
        htmlFor="title"
        required
        error={errors.title?.message}
        hint="4～30 个字，例如「帮拿菜鸟驿站快递」"
        extra={<span>{(errors.title ? 0 : 0) || ''}</span>}
      >
        <Input
          id="title"
          maxLength={30}
          placeholder="一句话说清要做什么"
          invalid={Boolean(errors.title)}
          {...register('title')}
        />
      </FormField>

      <FormField
        label="任务描述"
        htmlFor="description"
        required
        error={errors.description?.message}
        hint="10～500 个字，写清时间、地点、验收标准"
      >
        <Textarea
          id="description"
          rows={5}
          maxLength={500}
          placeholder="例如：快递在 3 号柜，取件码 88xxx，送到 5 号楼 302 门口拍照确认"
          invalid={Boolean(errors.description)}
          {...register('description')}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="赏金（元）" htmlFor="reward" required error={errors.reward?.message} hint="0.01～500">
          <Input
            id="reward"
            type="number"
            min={0.01}
            max={500}
            step="0.01"
            inputMode="decimal"
            placeholder="20.00"
            invalid={Boolean(errors.reward)}
            {...register('reward')}
          />
        </FormField>

        <FormField label="截止时间" htmlFor="deadline" required error={errors.deadline?.message}>
          <Input
            id="deadline"
            type="datetime-local"
            invalid={Boolean(errors.deadline)}
            {...register('deadline')}
          />
        </FormField>
      </div>

      <FormField label="地点" htmlFor="place" required error={errors.place?.message} hint="越具体越好找">
        <Input
          id="place"
          maxLength={40}
          placeholder="例如：三食堂门口 / 5 号楼 302"
          invalid={Boolean(errors.place)}
          {...register('place')}
        />
      </FormField>

      <div className="rounded-card bg-ink-100 p-3 text-xs leading-relaxed text-ink-600">
        发布后赏金会从钱包冻结，任务完成验收才结算给接单人；取消任务会原路退回。
      </div>

      <Button type="submit" size="lg" block loading={isSubmitting}>
        发布任务并冻结赏金
      </Button>
    </form>
  );
}
