import { api } from '@/lib/fetcher';
import type { VerifyRecord } from '@/types/api';

export interface VerifyFormPayload {
  student_no: string;
  name: string;
  college?: string;
  major?: string;
  grade?: string;
  file: File;
}

/** 上传学生证发起认证（multipart，字段名与后端一致） */
export function submitVerify(payload: VerifyFormPayload): Promise<VerifyRecord> {
  const form = new FormData();
  form.append('file', payload.file);
  form.append('student_no', payload.student_no);
  form.append('name', payload.name);
  if (payload.college) form.append('college', payload.college);
  if (payload.major) form.append('major', payload.major);
  if (payload.grade) form.append('grade', payload.grade);
  return api.upload<VerifyRecord>('/verify/upload', form);
}

/** 我的认证状态；没有记录返回 null */
export function fetchMyVerify(): Promise<VerifyRecord | null> {
  return api.get<VerifyRecord | null>('/verify/me');
}
