import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { adminAuthService } from '@/features/auth/services/admin-auth.service';
import { getErrorMessage } from '@/shared/utils/errors';

export { getErrorMessage };

export const useLogin = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: adminAuthService.login,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'auth'] });
      navigate('/dashboard');
    },
    onError: (error) => {
      console.error('Login error:', getErrorMessage(error));
    },
  });
};
