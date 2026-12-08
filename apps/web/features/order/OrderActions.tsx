'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { FormField, Select, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Money } from '@/components/ui/Money';
import { getActions } from '@/features/order/actions';
import type { OrderAction, OrderActionKey } from '@/features/order/actions';
import {
  acceptOrder,
  appealOrder,
  assignOrder,
  createReview,
  deliverOrder,
  listApplies,
} from '@/features/order/api';
import { cancelTask } from '@/features/task/api';
import { createSession } from '@/features/chat/api';
import { errorMessage } from '@/lib/fetcher';
import { toast } from '@/lib/store';
import type { ApplyItem, OrderDetail, User } from '@/types/api';

type Dialog = 'none' | 'applies' | 'deliver' | 'appeal' | 'review';

export interface OrderActionsProps {
  order: OrderDetail;
  user: User;
}

/**
 * 订单动作区：UI 完全由 `getActions()` 驱动，这里只做「动作 → 请求」的映射。
 * 任何一个按钮的不可用原因都由 actions.ts 提供，组件不重复判断业务状态。
 */
export function OrderActions({ order, user }: OrderActionsProps) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>('none');
  const [busy, setBusy] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [score, setScore] = useState('5');
  const [applies, setApplies] = useState<ApplyItem[] | null>(null);

  const actions = getActions({
    status: order.status,
    role: order.my_role,
    hasReviewed: order.has_reviewed,
    verified: user.verified,
    hoursSinceCompleted: order.completed_at
      ? (Date.now() - new Date(order.completed_at).getTime()) / 3_600_000
      : null,
  });

  const close = () => {
    setDialog('none');
    setText('');
  };

  const run = async (key: OrderActionKey, task: () => Promise<unknown>, success: string) => {
    setBusy(key);
    try {
      await task();
      toast(success, 'success');
      close();
      router.refresh();
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setBusy(null);
    }
  };

  const onAction = (action: OrderAction) => {
    switch (action.key) {
      case 'viewApplies':
        setDialog('applies');
        setApplies(null);
        listApplies(order.task_id)
          .then(setApplies)
          .catch((error: unknown) => toast(errorMessage(error), 'error'));
        return;
      case 'cancel':
        if (window.confirm(action.confirm ?? '确定取消任务吗？')) {
          void run('cancel', () => cancelTask(order.task_id), '任务已取消');
        }
        return;
      case 'deliver':
        setDialog('deliver');
        return;
      case 'accept':
        if (window.confirm(action.confirm ?? '确认验收通过？')) {
          void run('accept', () => acceptOrder(order.id), '已验收，赏金已结算');
        }
        return;
      case 'appeal':
        setDialog('appeal');
        return;
      case 'review':
        setDialog('review');
        return;
      case 'contact':
      case 'viewProgress':
        void run('contact', () => createSession(order.task_id).then((s) => router.push(`/messages/${s.id}`)), '');
        return;
      case 'urge':
        toast('已提醒对方尽快处理', 'info');
        return;
      case 'addEvidence':
        setDialog('appeal');
        return;
      default:
        return;
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action.key}
            variant={action.tone}
            size="sm"
            disabled={Boolean(action.reason)}
            disabledReason={action.reason}
            loading={busy === action.key}
            onClick={() => onAction(action)}
          >
            {action.label}
          </Button>
        ))}
      </div>

      <Modal open={dialog === 'applies'} title="申请列表" description="选定后赏金立即冻结，其余申请会自动取消" onClose={close}>
        {applies === null ? (
          <p className="py-6 text-center text-sm text-ink-500">加载中…</p>
        ) : applies.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-500">还没有人申请，等等看吧</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {applies.map((item) => (
              <li key={item.order_id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink-800">{item.taker_nickname ?? `同学 ${item.taker_id}`}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-ink-500">{item.note || '没有留言'}</p>
                  {item.taker_credit_score !== null ? (
                    <Badge className="mt-1 bg-ink-100 text-ink-600 ring-ink-200" title="信用分">
                      信用 {item.taker_credit_score}
                    </Badge>
                  ) : null}
                </div>
                <Button
                  size="sm"
                  loading={busy === 'assign'}
                  onClick={() =>
                    void run('assign', () => assignOrder(order.id, item.taker_id), '已选定接单人，赏金已冻结')
                  }
                >
                  选 TA
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Modal>

      <Modal
        open={dialog === 'deliver'}
        title="上传交付凭证"
        description="说明你的完成情况（照片/聊天记录可由双方另行确认）"
        onClose={close}
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              取消
            </Button>
            <Button
              loading={busy === 'deliver'}
              disabled={text.trim().length < 5}
              disabledReason={text.trim().length < 5 ? '至少写 5 个字说明完成情况' : undefined}
              onClick={() =>
                void run(
                  'deliver',
                  () => deliverOrder(order.id, text.trim()),
                  '已交付，等待雇主验收',
                )
              }
            >
              提交交付
            </Button>
          </>
        }
      >
        <FormField label="完成情况说明" hint="例如：已放在 302 门口，照片见聊天">
          <Textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={200} rows={4} />
        </FormField>
      </Modal>

      <Modal
        open={dialog === 'appeal'}
        title="发起申诉"
        description="申诉进入平台仲裁，48～72 小时内出结果，期间赏金保持冻结"
        onClose={close}
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              取消
            </Button>
            <Button
              variant="danger"
              loading={busy === 'appeal'}
              disabled={text.trim().length < 10}
              disabledReason={text.trim().length < 10 ? '请至少写 10 个字说明情况' : undefined}
              onClick={() => void run('appeal', () => appealOrder(order.id, text.trim()), '申诉已提交，等待平台仲裁')}
            >
              提交申诉
            </Button>
          </>
        }
      >
        <FormField label="申诉理由" hint="写清事实、时间与你的诉求">
          <Textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={200} rows={4} />
        </FormField>
      </Modal>

      <Modal
        open={dialog === 'review'}
        title="评价对方"
        description="评价会影响对方信用分，提交后不可修改"
        onClose={close}
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              取消
            </Button>
            <Button
              loading={busy === 'review'}
              onClick={() =>
                void run(
                  'review',
                  () => createReview({ order_id: order.id, score: Number(score), comment: text.trim() || undefined }),
                  '评价已提交',
                )
              }
            >
              提交评价
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="评分">
            <Select value={score} onChange={(event) => setScore(event.target.value)}>
              <option value="5">5 分 · 非常满意</option>
              <option value="4">4 分 · 满意</option>
              <option value="3">3 分 · 一般</option>
              <option value="2">2 分 · 不满意</option>
              <option value="1">1 分 · 很差</option>
            </Select>
          </FormField>
          <FormField label="评价内容（选填）">
            <Textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={200} rows={3} />
          </FormField>
          <p className="text-xs text-ink-500">
            本单赏金 <Money value={order.reward} size="sm" />
          </p>
        </div>
      </Modal>
    </>
  );
}
