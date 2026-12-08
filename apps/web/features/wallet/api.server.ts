/** 钱包相关的服务端取数（RSC 用；浏览器侧请用 `features/wallet/api.ts`）。 */
import { serverApi } from '@/lib/server-api';
import type { FundFlow, Paginated, Wallet } from '@/types/api';

export function serverGetWallet(): Promise<Wallet> {
  return serverApi.get<Wallet>('/wallet');
}

export function serverListFundFlows(page = 1, pageSize = 20): Promise<Paginated<FundFlow>> {
  return serverApi.get<Paginated<FundFlow>>(
    `/wallet/flows?page=${page}&page_size=${pageSize}`,
  );
}
