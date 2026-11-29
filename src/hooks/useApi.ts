import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { CATALOG } from '../data/catalog';
import type { AdminStats, Bike, Booking, Page, User } from '../types';

export interface BikeFilters {
  type?: string;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  color?: string;
  page?: number;
  size?: number;
}

function filteredFallback(filters: BikeFilters): Bike[] {
  return CATALOG.filter((bike) => {
    if (filters.type && filters.type !== 'ALL' && bike.type !== filters.type) return false;
    if (filters.status && filters.status !== 'ALL' && bike.status !== filters.status) return false;
    if (filters.minPrice && bike.pricePerHour < filters.minPrice) return false;
    if (filters.maxPrice && bike.pricePerHour > filters.maxPrice) return false;
    if (filters.color && !bike.colorOptions.includes(filters.color)) return false;
    return true;
  });
}

/** Drop UI-only sentinel values so Spring never receives type=ALL&status=ALL. */
function apiParams(filters: BikeFilters): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  (Object.entries(filters) as Array<[keyof BikeFilters, string | number | undefined]>).forEach(([key, value]) => {
    if (value === undefined || value === '') return;
    if ((key === 'type' || key === 'status') && value === 'ALL') return;
    params[key] = value;
  });
  return params;
}

export function useBikes(filters: BikeFilters = {}) {
  return useQuery<Bike[]>({
    queryKey: ['bikes', filters],
    queryFn: async () => {
      try {
        const { data } = await api.get<Page<Bike> | Bike[]>('/bikes', { params: apiParams(filters) });
        return Array.isArray(data) ? data : data.content;
      } catch {
        // The catalog fallback keeps the experience alive when the API is offline.
        return filteredFallback(filters);
      }
    },
  });
}

export function useBike(id?: string) {
  return useQuery<Bike>({
    queryKey: ['bike', id],
    enabled: Boolean(id),
    queryFn: async () => {
      try {
        const { data } = await api.get<Bike>(`/bikes/${id}`);
        return data;
      } catch {
        const fallback = CATALOG.find((bike) => bike.id === Number(id));
        if (!fallback) throw new Error('Bike not found');
        return fallback;
      }
    },
  });
}

export function useMyBookings() {
  return useQuery<Booking[]>({
    queryKey: ['bookings', 'my'],
    queryFn: async () => {
      const { data } = await api.get<Booking[]>('/bookings/my');
      return data;
    },
  });
}

export function useAllBookings() {
  return useQuery<Booking[]>({
    queryKey: ['bookings', 'all'],
    queryFn: async () => {
      const { data } = await api.get<Booking[] | { content?: Booking[] }>('/bookings');
      if (Array.isArray(data)) return data;
      return data?.content ?? [];
    },
  });
}

export function useAdminStats() {
  return useQuery<AdminStats>({
    queryKey: ['admin', 'stats'],
    queryFn: async () => {
      const { data } = await api.get<AdminStats>('/admin/stats');
      return data;
    },
  });
}

interface Credentials {
  email: string;
  password: string;
}

function useAuthMutation(endpoint: string) {
  const queryClient = useQueryClient();
  return useMutation<{ token: string; user: User }, Error, Credentials & { fullName?: string; phone?: string }>({
    mutationFn: async (values) => {
      const { data } = await api.post<{ token: string; user: User }>(endpoint, values);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export const useLogin = () => useAuthMutation('/auth/login');
export const useRegister = () => useAuthMutation('/auth/register');

export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation<Booking, Error, { bikeId: number; startTime: string; endTime: string }>({
    mutationFn: async (values) => {
      const { data } = await api.post<Booking>('/bookings', values);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bookings'] }),
  });
}

export function useCancelBooking() {
  const queryClient = useQueryClient();
  return useMutation<Booking, Error, number>({
    mutationFn: async (id) => {
      const { data } = await api.patch<Booking>(`/bookings/${id}/cancel`);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bookings'] }),
  });
}

export function useUpdateBookingStatus() {
  const queryClient = useQueryClient();
  return useMutation<Booking, Error, { id: number; status: string }>({
    mutationFn: async ({ id, status }) => {
      const { data } = await api.patch<Booking>(`/bookings/${id}/status`, { status });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bookings'] }),
  });
}

export function useSaveBike() {
  const queryClient = useQueryClient();
  return useMutation<Bike, Error, Partial<Bike> & { id?: number }>({
    mutationFn: async (values) => {
      const { data } = values.id
        ? await api.put<Bike>(`/bikes/${values.id}`, values)
        : await api.post<Bike>('/bikes', values);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bikes'] }),
  });
}

export function useDeleteBike() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, number>({
    mutationFn: async (id) => {
      await api.delete(`/bikes/${id}`);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bikes'] }),
  });
}
