'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/fetcher';
import { getChatChannel } from '@/lib/ws';
import { toast } from '@/lib/store';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Field';
import { Time } from '@/components/ui/Time';
import { sendMessage } from './api';
import type { Message } from '@/types/api';

export interface ChatPanelProps {
  sessionId: number;
  currentUserId: number;
  /** 首屏由 RSC 传入（按时间正序） */
  initialMessages: Message[];
  counterpartName: string;
  taskTitle?: string | null;
  taskId: number;
}

export function ChatPanel({
  sessionId,
  currentUserId,
  initialMessages,
  counterpartName,
  taskTitle,
  taskId,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [online, setOnline] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const append = useCallback((message: Message) => {
    setMessages((prev) => (prev.some((item) => item.id === message.id) ? prev : [...prev, message]));
  }, []);

  useEffect(() => {
    const { channel, release } = getChatChannel(sessionId);
    const offMessage = channel.subscribeMessage(append);
    const offStatus = channel.subscribeStatus((status) => setOnline(status === 'open'));
    channel.connect();
    return () => {
      offMessage();
      offStatus();
      release();
    };
  }, [append, sessionId]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  async function handleSend() {
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true);
    try {
      const created = await sendMessage(sessionId, content);
      append(created);
      setDraft('');
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex h-[calc(100dvh-13rem)] min-h-[26rem] flex-col rounded-card bg-white shadow-card ring-1 ring-ink-100">
      <header className="flex items-center justify-between gap-3 border-b border-ink-100 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink-900">
            与 {counterpartName} 的对话
          </p>
          <p className="mt-0.5 truncate text-xs text-ink-400">
            {taskTitle ?? `任务 #${taskId}`}
          </p>
        </div>
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px]',
            online ? 'bg-success/10 text-success' : 'bg-ink-100 text-ink-500',
          )}
        >
          <span
            className={cn('h-1.5 w-1.5 rounded-full', online ? 'bg-success' : 'bg-ink-400')}
            aria-hidden
          />
          {online ? '实时连接中' : '连接断开，重连中'}
        </span>
      </header>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-400">
            还没有消息，先打个招呼吧。约定清楚交付物与时间，能少很多纠纷。
          </p>
        ) : (
          messages.map((message) => {
            const mine = message.sender_id === currentUserId;
            return (
              <div key={message.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                <div className={cn('max-w-[78%]', mine ? 'items-end' : 'items-start')}>
                  <div
                    className={cn(
                      'whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm leading-relaxed',
                      mine
                        ? 'rounded-br-md bg-brand-500 text-white'
                        : 'rounded-bl-md bg-ink-100 text-ink-800',
                    )}
                  >
                    {message.content}
                  </div>
                  <p className={cn('mt-1 text-[11px] text-ink-400', mine ? 'text-right' : '')}>
                    <Time value={message.created_at} mode="time" />
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-ink-100 p-3">
        <div className="flex items-end gap-2">
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="输入消息，Enter 发送，Shift + Enter 换行"
            rows={2}
            maxLength={1000}
            className="min-h-[44px] flex-1"
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                void handleSend();
              }
            }}
          />
          <Button onClick={() => void handleSend()} loading={sending} disabled={!draft.trim()}>
            发送
          </Button>
        </div>
        <p className="mt-1.5 text-[11px] text-ink-400">
          平台只做聊天记录留存，请勿在对话中进行站外交易。
        </p>
      </div>
    </div>
  );
}
