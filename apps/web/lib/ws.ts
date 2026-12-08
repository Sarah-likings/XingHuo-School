/**
 * WebSocket 客户端（单例，自己管重连）。
 *
 * 后端：`WS /ws/chat/{sessionId}`，鉴权靠 Cookie；推送体是 `MessageOut`（无 envelope）。
 * 约定：
 *   - 心跳 30s 一次（后端只做 receive_text，收到什么都会丢弃）；
 *   - 断线重连指数退避 1s → 2s → 4s → 8s，上限 30s；
 *   - 同一 session 只保持一条连接，多个订阅者共享。
 */
import type { Message } from '@/types/api';

type Status = 'idle' | 'connecting' | 'open' | 'closed';

type MessageHandler = (message: Message) => void;
type StatusHandler = (status: Status) => void;

const HEARTBEAT_MS = 30_000;
const BACKOFF = [1_000, 2_000, 4_000, 8_000];
const MAX_BACKOFF = 30_000;

function wsBase(): string {
  const explicit = process.env.NEXT_PUBLIC_WS_BASE;
  if (explicit) return explicit.replace(/\/$/, '');
  if (typeof window === 'undefined') return 'ws://localhost:8000';
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = process.env.NEXT_PUBLIC_API_HOST ?? 'localhost:8000';
  return `${protocol}//${host}`;
}

class ChatChannel {
  private socket: WebSocket | null = null;
  private heartbeat: ReturnType<typeof setInterval> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private attempt = 0;
  private closedByUser = false;
  private status: Status = 'idle';
  private readonly messageHandlers = new Set<MessageHandler>();
  private readonly statusHandlers = new Set<StatusHandler>();

  constructor(private readonly sessionId: number) {}

  get currentStatus(): Status {
    return this.status;
  }

  subscribeMessage(handler: MessageHandler): () => void {
    this.messageHandlers.add(handler);
    return () => this.messageHandlers.delete(handler);
  }

  subscribeStatus(handler: StatusHandler): () => void {
    this.statusHandlers.add(handler);
    handler(this.status);
    return () => this.statusHandlers.delete(handler);
  }

  connect(): void {
    if (typeof window === 'undefined') return;
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.closedByUser = false;
    this.setStatus('connecting');

    const url = `${wsBase()}/ws/chat/${this.sessionId}`;
    const socket = new WebSocket(url);
    this.socket = socket;

    socket.onopen = () => {
      this.attempt = 0;
      this.setStatus('open');
      this.startHeartbeat();
    };

    socket.onmessage = (event: MessageEvent<string>) => {
      let payload: unknown;
      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }
      if (payload && typeof payload === 'object' && 'id' in payload && 'content' in payload) {
        const message = payload as Message;
        this.messageHandlers.forEach((handler) => handler(message));
      }
    };

    socket.onerror = () => {
      /* onclose 一定会跟着触发，这里不重复处理 */
    };

    socket.onclose = () => {
      this.stopHeartbeat();
      this.socket = null;
      this.setStatus('closed');
      if (this.closedByUser) return;
      this.scheduleReconnect();
    };
  }

  close(): void {
    this.closedByUser = true;
    this.stopHeartbeat();
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    this.socket?.close();
    this.socket = null;
    this.setStatus('idle');
  }

  private scheduleReconnect(): void {
    const delay = BACKOFF[Math.min(this.attempt, BACKOFF.length - 1)] ?? MAX_BACKOFF;
    this.attempt += 1;
    const next = Math.min(delay * this.attempt, MAX_BACKOFF);
    this.retryTimer = setTimeout(() => this.connect(), next);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeat = setInterval(() => {
      if (this.socket?.readyState === WebSocket.OPEN) {
        this.socket.send(JSON.stringify({ type: 'ping', ts: Date.now() }));
      }
    }, HEARTBEAT_MS);
  }

  private stopHeartbeat(): void {
    if (this.heartbeat) {
      clearInterval(this.heartbeat);
      this.heartbeat = null;
    }
  }

  private setStatus(status: Status): void {
    this.status = status;
    this.statusHandlers.forEach((handler) => handler(status));
  }
}

const channels = new Map<number, ChatChannel>();

/** 取得（必要时创建）某会话的连接；组件卸载时调用返回的 release */
export function getChatChannel(sessionId: number): {
  channel: ChatChannel;
  release: () => void;
} {
  let channel = channels.get(sessionId);
  if (!channel) {
    channel = new ChatChannel(sessionId);
    channels.set(sessionId, channel);
  }
  let released = false;
  return {
    channel,
    release: () => {
      if (released) return;
      released = true;
      channel?.close();
      channels.delete(sessionId);
    },
  };
}
