'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { FormField, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { applyTask, cancelTask } from '@/features/task/api';
import { createSession } from '@/features/chat/api';
import { errorMessage } from '@/lib/fetcher';
import { toast } from '@/lib/store';
import type { TaskDetail, User } from '@/types/api';

export interface TaskActionsProps {
  task: TaskDetail;
  user: User;
}

/**
 * 任务详情的动作区（《技术要求》3.8）：
 *  - 雇主：取消任务 / 查看申请 / 私聊接单人（进入订单后）
 *  - 其他同学：申请接单（需实名 + 未满申请上限）
 */
export function TaskActions({ task, user }: TaskActionsProps) {
  const router = useRouter();
  const [applyOpen, setApplyOpen] = useState(false);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [chatting, setChatting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isOwner = task.publisher_id === user.id;
  const closed = task.status !== 'OPEN';

  const submitApply = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await applyTask(task.id, note.trim());
      toast('申请已提交，等待雇主选定', 'success');
      setApplyOpen(false);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('取消后任务下架，确定取消吗？')) return;
    setCancelling(true);
    try {
      await cancelTask(task.id);
      toast('任务已取消', 'success');
      router.refresh();
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleChat = async () => {
    setChatting(true);
    try {
      const session = await createSession(task.id);
      router.push(`/messages/${session.id}`);
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setChatting(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {isOwner ? (
        <>
          <Button variant="secondary" block onClick={handleChat} loading={chatting}>
            和接单人聊聊
          </Button>
          <Button
            variant="ghost"
            block
            onClick={handleCancel}
            loading={cancelling}
            disabled={closed}
            disabledReason={closed ? '任务已不在待接单状态' : undefined}
          >
            取消任务
          </Button>
        </>
      ) : (
        <>
          <Button
            block
            size="lg"
            onClick={() => setApplyOpen(true)}
            disabled={closed || !user.verified || task.publisher_id === user.id}
            disabledReason={
              closed
                ? '任务已结束，无法申请'
                : !user.verified
                  ? '完成校园认证后才能申请接单'
                  : undefined
            }
          >
            申请接单
          </Button>
          <Button variant="secondary" block onClick={handleChat} loading={chatting}>
            先和雇主聊聊
          </Button>
          {!user.verified ? (
            <p className="text-center text-xs text-ink-500">
              需要先完成
              <a href="/verify" className="mx-1 font-medium text-brand-600">
                校园认证
              </a>
              才能接单
            </p>
          ) : null}
        </>
      )}

      <Modal
        open={applyOpen}
        title="申请接单"
        description="简短说明你能怎么完成，雇主选定后会冻结赏金并通知你"
        onClose={() => setApplyOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setApplyOpen(false)}>
              取消
            </Button>
            <Button onClick={submitApply} loading={submitting}>
              提交申请
            </Button>
          </>
        }
      >
        <FormField
          label="申请说明"
          htmlFor="apply-note"
          hint="最多 100 字，例如「今晚 8 点可以到菜鸟驿站」"
          error={error ?? undefined}
        >
          <Textarea
            id="apply-note"
            value={note}
            maxLength={100}
            rows={3}
            placeholder="说说你打算怎么完成这个任务"
            onChange={(event) => setNote(event.target.value)}
          />
        </FormField>
      </Modal>
    </div>
  );
}
