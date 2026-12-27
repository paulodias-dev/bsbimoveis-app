import type { RewardWallet as Wallet } from './rewards';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useScope } from '@/features/discovery/queries';
import { usePainelStore } from '@/stores/usePainelStore';
import { apiClient } from '@/services/apiClient';
import type { PaginatedResponse, ResourceResponse } from '@/types/api';
import type { Lead } from './model';

export function useLeads() {
  const owner = useScope();
  return useQuery({
    queryKey: ['leads', owner],
    enabled: !!owner,
    queryFn: async ({ signal }) => {
      const rows = new Map<number, Lead>();
      for (let page = 1; ; page++) {
        const result = await apiClient.get<PaginatedResponse<Lead>>(
          '/me/property-leads?per_page=100&page=' + page,
          { signal },
        );
        if (result.meta.current_page !== page || !Number.isSafeInteger(result.meta.last_page))
          throw new Error('Paginação de contatos inválida.');
        result.data.forEach((l) => rows.set(l.id, l));
        if (page >= result.meta.last_page) return [...rows.values()];
      }
    },
  });
}
export function useWallet() {
  const owner = useScope();
  return useQuery({
    queryKey: ['wallet', owner],
    enabled: !!owner,
    queryFn: ({ signal }) => apiClient.get<ResourceResponse<Wallet>>('/me/rewards', { signal }),
    select: (r) => r.data,
  });
}
export function useRefreshCommerce() {
  const client = useQueryClient();
  return () =>
    Promise.all([
      usePainelStore.getState().hydrate(true),
      ...[
        'wallet',
        'subscription',
        'referrals',
        'featured',
        'discovery',
        'feature-history',
        'owned-feature',
      ].map((k) => client.invalidateQueries({ queryKey: [k] })),
    ]);
}
