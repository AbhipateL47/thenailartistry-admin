import { useQuery } from '@tanstack/react-query';
import { adminAuthService } from '@/features/auth/services/admin-auth.service';

export type { AdminUser } from '@/features/auth/services/admin-auth.service';

export const useAdminAuth = () => {
  return useQuery({
    queryKey: ['admin', 'auth'],
    queryFn: adminAuthService.getMe,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
};
