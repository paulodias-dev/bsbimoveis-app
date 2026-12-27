import { create } from 'zustand';
import { apiClient } from '@/services/apiClient';
import { allProperties } from '@/features/properties/portfolio';
import type { PaginatedResponse, Property, ResourceResponse, Subscription } from '@/types/api';

interface PainelState {
  isLoading: boolean;
  hasHydrated: boolean;
  error: string | null;
  properties: Property[];
  subscription: Subscription | null;
  hydrate: (force?: boolean) => Promise<void>;
  refreshProperties: () => Promise<void>;
  reset: () => void;
}
const initial = {
  isLoading: false,
  hasHydrated: false,
  error: null,
  properties: [],
  subscription: null,
};
let revision = 0;
export const usePainelStore = create<PainelState>((set, get) => ({
  ...initial,
  hydrate: async (force = false) => {
    if (!force && (get().isLoading || get().hasHydrated)) return;
    const request = ++revision;
    const current = () => request === revision;
    set({ isLoading: true, error: null });
    const [list, plan] = await Promise.allSettled([
      allProperties(
        (page) => apiClient.get<PaginatedResponse<Property>>('/me/properties?page=' + page),
        current,
      ),
      apiClient.get<ResourceResponse<Subscription | null>>('/subscription'),
    ]);
    if (!current()) return;
    set({
      properties: list.status === 'fulfilled' ? list.value : get().properties,
      subscription: plan.status === 'fulfilled' ? plan.value.data : get().subscription,
      isLoading: false,
      hasHydrated: list.status === 'fulfilled',
      error:
        list.status === 'rejected'
          ? 'Não foi possível atualizar os imóveis.'
          : plan.status === 'rejected'
            ? 'Não foi possível atualizar a assinatura.'
            : null,
    });
  },
  refreshProperties: () => get().hydrate(true),
  reset: () => {
    revision++;
    set(initial);
  },
}));
