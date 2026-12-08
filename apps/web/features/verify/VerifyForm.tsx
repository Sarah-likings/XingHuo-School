'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { FormField, Input } from '@/components/ui/Field';
import { FormError, FormHint } from '@/components/ui/FormFeedback';
import { toast } from '@/lib/store';
import { errorMessage } from '@/lib/fetcher';
import { submitVerify } from '@/features/verify/api';
import type { VerifyRecord } from '@/types/api';

const MAX_SIZE_MB = 5;
const ACCEPT = 'image/jpeg,image/png,image/webp';

export interface VerifyFormProps {
  /** 已提交但被驳回时用于预填 */
  defaultStudentNo?: string;
  defaultName?: string;
  defaultCollege?: string;
  defaultMajor?: string;
  defaultGrade?: string;
  onSubmitted?: (record: VerifyRecord) => void;
}

export function VerifyForm({
  defaultStudentNo = '',
  defaultName = '',
  defaultCollege = '',
  defaultMajor = '',
  defaultGrade = '',
  onSubmitted,
}: VerifyFormProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [studentNo, setStudentNo] = useState(defaultStudentNo);
  const [name, setName] = useState(defaultName);
  const [college, setCollege] = useState(defaultCollege);
  const [major, setMajor] = useState(defaultMajor);
  const [grade, setGrade] = useState(defaultGrade);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleFile(file: File | undefined) {
    setError(null);
    if (!file) {
      setPreview(null);
      return;
    }
    if (!ACCEPT.split(',').includes(file.type)) {
      setError('只支持 JPG / PNG / WebP 格式的学生证照片');
      setPreview(null);
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`照片不能超过 ${MAX_SIZE_MB} MB`);
      setPreview(null);
      return;
    }
    setPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError('请上传学生证照片');
      return;
    }
    if (!studentNo.trim() || !name.trim()) {
      setError('学号与姓名必须填写，且要与学生证一致');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const record = await submitVerify({
        file,
        student_no: studentNo.trim(),
        name: name.trim(),
        college: college.trim() || undefined,
        major: major.trim() || undefined,
        grade: grade.trim() || undefined,
      });
      toast('已提交，等待管理员审核（通常 1 个工作日内）', 'success');
      onSubmitted?.(record);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FormField label="学生证照片" htmlFor="verify-file" required hint="拍清楚学号与姓名页，信息需可辨认">
        <input
          id="verify-file"
          ref={fileRef}
          type="file"
          accept={ACCEPT}
          onChange={(event) => handleFile(event.target.files?.[0])}
          className="block w-full cursor-pointer rounded-lg border border-dashed border-ink-300 bg-ink-50 px-3 py-6 text-sm text-ink-500 file:mr-3 file:rounded-md file:border-0 file:bg-white file:px-3 file:py-1.5 file:text-sm file:text-ink-700 hover:border-brand-400"
        />
      </FormField>

      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview}
          alt="学生证预览"
          className="max-h-56 w-auto rounded-lg ring-1 ring-ink-100"
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="学号" htmlFor="verify-student-no" required>
          <Input
            id="verify-student-no"
            value={studentNo}
            onChange={(event) => setStudentNo(event.target.value)}
            maxLength={32}
            autoComplete="off"
            placeholder="如 32401113"
          />
        </FormField>
        <FormField label="姓名" htmlFor="verify-name" required>
          <Input
            id="verify-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={64}
            placeholder="与学生证一致"
          />
        </FormField>
        <FormField label="学院" htmlFor="verify-college">
          <Input
            id="verify-college"
            value={college}
            onChange={(event) => setCollege(event.target.value)}
            maxLength={64}
            placeholder="如 计算机学院"
          />
        </FormField>
        <FormField label="专业" htmlFor="verify-major">
          <Input
            id="verify-major"
            value={major}
            onChange={(event) => setMajor(event.target.value)}
            maxLength={64}
            placeholder="如 软件工程"
          />
        </FormField>
        <FormField label="年级" htmlFor="verify-grade">
          <Input
            id="verify-grade"
            value={grade}
            onChange={(event) => setGrade(event.target.value)}
            maxLength={16}
            placeholder="如 2024"
          />
        </FormField>
      </div>

      {error ? <FormError>{error}</FormError> : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={submitting}>
          提交认证
        </Button>
        <Link href="/tasks" className="text-sm text-ink-500 underline-offset-2 hover:underline">
          稍后再说
        </Link>
      </div>

      <FormHint>
        照片仅用于学校身份核验，不会公开展示；审核通过后本页显示「已认证」。
      </FormHint>
    </form>
  );
}
