import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { User, Screening, UserProfile, CreateScreeningDto } from '@manasbridge/shared';
import { get, put, post } from '../lib/api-client';
import { createMockScreeningHistory, mockSubmitScreening } from '../lib/mock-data';

export function useUserProfile() {
  return useQuery({
    queryKey: ['user', 'profile'],
    queryFn: async () => {
      const result = await get<User>('/users/me');
      if (!result.success) throw new Error(result.error ?? 'Failed to fetch profile');
      return result.data!;
    },
    retry: 1,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (profile: Partial<UserProfile>) => {
      const result = await put<User>('/users/me', profile);
      if (!result.success) throw new Error(result.error ?? 'Failed to update profile');
      return result.data!;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['user', 'profile'], data);
    },
  });
}

export function useScreeningHistory() {
  return useQuery({
    queryKey: ['screenings', 'history'],
    queryFn: async (): Promise<Screening[]> => {
      // Mock data until EPIC 5 ships
      return createMockScreeningHistory(8);
    },
  });
}

export function useSubmitScreening() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (dto: CreateScreeningDto) => {
      // Mock until EPIC 5 ships — swap to: post<Screening>('/screenings', dto)
      return mockSubmitScreening({
        screening_type: dto.screening_type,
        responses: dto.responses,
        total_score: dto.total_score,
        severity: dto.severity,
        safety_flag: dto.safety_flag,
        recommended_action: dto.recommended_action,
        language: dto.language,
        session_duration_seconds: dto.session_duration_seconds,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['screenings', 'history'] });
    },
  });
}

export function useUpdateEmergencyContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (phone: string) => {
      const result = await put<User>('/users/me/emergency-contact', {
        emergency_contact_phone: phone,
      });
      if (!result.success) throw new Error(result.error ?? 'Failed to update emergency contact');
      return result.data!;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['user', 'profile'], data);
    },
  });
}

export function useUpdateAshaWorker() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (phone: string) => {
      const result = await put<User>('/users/me/asha-worker', {
        asha_worker_phone: phone,
      });
      if (!result.success) throw new Error(result.error ?? 'Failed to update ASHA worker');
      return result.data!;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['user', 'profile'], data);
    },
  });
}
