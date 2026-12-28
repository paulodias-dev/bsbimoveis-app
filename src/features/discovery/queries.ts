import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { create } from 'zustand';
import { useAuth } from '@/features/auth/AuthProvider';
import { apiClient } from '@/services/apiClient';
import type { Property, PaginatedResponse, ResourceResponse } from '@/types/api';
import { emptyFilters, nextPage, listingRequest, type Filters, type Viewport } from './model';

interface SearchState {
  filters: Filters;
  bounds?: Viewport;
  setBounds: (bounds?: Viewport) => void;
  apply: (filters: Filters, bounds?: Viewport) => void;
}
export const useSearch = create<SearchState>((set) => ({
  filters: emptyFilters,
  setBounds: (bounds) => set({ bounds }),
  apply: (filters, bounds) => set({ filters, bounds }),
}));
export function useScope() {
  const { user, isAuthenticated } = useAuth();
  return isAuthenticated ? (user?.id ?? null) : null;
}
export function useListings(
  kind: 'results' | 'map' | 'favorites' | 'recent',
  filters = emptyFilters,
  region?: Viewport,
) {
  const request = listingRequest(kind, useScope(), filters, region);
  return useInfiniteQuery({
    queryKey: request.queryKey,
    enabled: request.enabled,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      apiClient.get<PaginatedResponse<Property>>(request.url(pageParam), {
        auth: request.auth,
        signal,
      }),
    getNextPageParam: nextPage,
  });
}
export function useListing(id: number) {
  const owner = useScope();
  return useQuery({
    queryKey: ['discovery', owner, 'detail', id],
    enabled: Number.isSafeInteger(id) && id > 0,
    queryFn: ({ signal }) =>
      apiClient.get<ResourceResponse<Property>>('/properties/' + id, {
        auth: owner !== null,
        signal,
      }),
  });
}
