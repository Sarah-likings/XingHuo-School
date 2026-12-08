import { api } from '@/lib/fetcher';
import { buildQuery } from '@/lib/query';
import type { FundFlow, Paginated, Wallet } from '@/types/api';

export function getWallet(): Promise<Wallet> {
  return api.get<Wallet>('/wallet');
}

export function listFundFlows(page = 1, pageSize = 20): Promise<Paginated<FundFlow>> {
  return api.get<Paginated<FundFlow>>(`/wallet/flows${buildQuery({ page, page_size: pageSize })}`);
}
