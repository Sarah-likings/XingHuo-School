'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';

import { Button } from '@/components/ui/Button';
import { FormField, Textarea } from '@/components/ui/Field';
import { FormError } from '@/components/ui/FormFeedback';
import { toast } from '@/lib/store';
import { errorMessage } from '@/lib/fetcher';
import { reviewVerify } from '@/features/admin/api';
import type { VerifyRecord } from '@/types/api';

export interface VerifyRowProps {
  record: VerifyRecord;
}

/** 审核台单行：通过 / 驳回（驳回必须填原因，用户端会看到这句话） */
export function VerifyRow({ record }: VerifyRowProps) {
  const router = useRouter();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [, startTransition] = useTransition();

  async function submit(approve: boolean) {
    if (!approve && !reason.trim()) {
      setError('驳回必须说明原因');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await reviewVerify(record.id, approve, approve ? undefined : reason.trim());
      toast(approve ? '已通过认证' : '已驳回', 'success');
      setRejecting(false);
      setReason('');
      startTransition(() => router.refresh());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <li className="px-4 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink-900">
            {record.name}
            <span className="ml-2 font-normal text-ink-500">{record.student_no}</span>
          </p>
          <p className="mt-1 text-xs text-ink-400">
            {[record.college, record.major, record.grade].filter(Boolean).join(' · ') ||
              '未填写院系信息'}
            {` · 用户 #${record.user_id}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => void submit(true)} loading={submitting}>
            通过
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setRejecting((prev) => !prev)}
            disabled={submitting}
          >
            驳回
          </Button>
        </div>
      </div>

      {rejecting ? (
        <div className="mt-3 space-y-2 rounded-lg bg-ink-50 p-3">
          <FormField label="驳回原因" htmlFor={`reason-${record.id}`} required>
            <Textarea
              id={`reason-${record.id}`}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={255}
              rows={2}
              placeholder="例如：学生证照片模糊，请重新上传清晰照片"
            />
          </FormField>
          {error ? <FormError>{error}</FormError> : null}
          <div className="flex gap-2">
            <Button size="sm" variant="danger" onClick={() => void submit(false)} loading={submitting}>
              确认驳回
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRejecting(false)}>
              取消
            </Button>
          </div>
        </div>
      ) : error ? (
        <div className="mt-2">
          <FormError>{error}</FormError>
        </div>
      ) : null}
    </li>
  );
}
