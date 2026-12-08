import type { Metadata, Viewport } from 'next';

import { Toaster } from '@/components/ui/Toast';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '星火校园 · 校内互助平台',
    template: '%s · 星火校园',
  },
  description: '校园实名认证 + 平台资金担保的互助平台：发布任务、接单赚取赏金、评价与申诉全流程。',
  applicationName: '星火校园',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#f25c22',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-dvh bg-ink-100">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
