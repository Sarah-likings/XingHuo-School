import { api } from '@/lib/fetcher';
import { buildQuery } from '@/lib/query';
import type {
  AIDraft,
  ApplyItem,
  Paginated,
  Task,
  TaskCategory,
  TaskCreatePayload,
  TaskDetail,
} from '@/types/api';

export interface TaskListParams {
  page?: number;
  page_size?: number;
  category?: TaskCategory | null;
  min_reward?: string | null;
  max_reward?: string | null;
}

/** 任务大厅（服务端组件用 `serverTaskApi.list`，见下） */
export function listTasks(params: TaskListParams = {}): Promise<Paginated<Task>> {
  return api.get<Paginated<Task>>(`/tasks${buildQuery({ ...params, page_size: params.page_size ?? 20 })}`);
}

export function getTask(taskId: number): Promise<TaskDetail> {
  return api.get<TaskDetail>(`/tasks/${taskId}`);
}

export function createTask(payload: TaskCreatePayload): Promise<Task> {
  return api.post<Task>('/tasks', payload);
}

export function applyTask(taskId: number, note: string): Promise<unknown> {
  return api.post(`/tasks/${taskId}/apply`, { note });
}

export function cancelTask(taskId: number): Promise<unknown> {
  return api.post(`/tasks/${taskId}/cancel`);
}

/** AI 生成任务草稿（需登录 + 校园认证；后端入参字段名是 `text`） */
export function aiDraft(text: string): Promise<AIDraft> {
  return api.post<AIDraft>('/tasks/ai-draft', { text });
}

/** 雇主查看某任务的申请列表 */
export function listApplies(taskId: number): Promise<ApplyItem[]> {
  return api.get<ApplyItem[]>(`/tasks/${taskId}/applies`);
}
