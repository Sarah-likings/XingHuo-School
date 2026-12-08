import { z } from 'zod';

import { TASK_CATEGORY } from '@/lib/constants';
import type { TaskCategory } from '@/types/api';

const CATEGORY_VALUES = Object.keys(TASK_CATEGORY) as [TaskCategory, ...TaskCategory[]];

/** 与后端 `TaskCreateRequest` 约束一致 */
export const taskCreateSchema = z.object({
  category: z.enum(CATEGORY_VALUES, { errorMap: () => ({ message: '请选择任务分类' }) }),
  title: z
    .string()
    .trim()
    .min(4, '标题至少 4 个字')
    .max(30, '标题最多 30 个字'),
  description: z
    .string()
    .trim()
    .min(10, '描述至少 10 个字，写清楚要求更容易被接单')
    .max(500, '描述最多 500 个字'),
  reward: z
    .string()
    .trim()
    .min(1, '请填写赏金')
    .refine((value) => Number.isFinite(Number(value)), '赏金必须是数字')
    .refine((value) => Number(value) >= 0.01, '赏金至少 0.01 元')
    .refine((value) => Number(value) <= 500, '单笔赏金上限 500 元'),
  place: z.string().trim().min(2, '写个具体地点，例如「三食堂门口」').max(40, '地点最多 40 个字'),
  deadline: z
    .string()
    .min(1, '请选择截止时间')
    .refine((value) => {
      const time = new Date(value).getTime();
      return Number.isFinite(time) && time > Date.now();
    }, '截止时间必须晚于现在'),
});

export type TaskCreateForm = z.infer<typeof taskCreateSchema>;

/** `datetime-local` 的值是本地时间（无时区），提交前转成带时区的 ISO 串 */
export function toISODateTime(localValue: string): string {
  return new Date(localValue).toISOString();
}
