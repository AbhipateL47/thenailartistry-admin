import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customerService } from '@/features/customers/services/customer.service';
import { toast } from '@/shared/utils/toast';
import { getErrorMessage } from '@/shared/utils/errors';

export type { AdminCustomer, CustomersParams } from '@/features/customers/services/customer.service';

export const useAdminCustomers = (params: import('@/features/customers/services/customer.service').CustomersParams = {}) => {
  return useQuery({
    queryKey: ['admin', 'customers', params],
    queryFn: ({ signal }) => customerService.getCustomers(params, signal),
    placeholderData: (previousData) => previousData,
  });
};

export const useRestoreCustomer = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: customerService.restoreCustomer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] });
      toast.success('Customer restored successfully');
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useBulkRestoreCustomers = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: customerService.bulkRestoreCustomers,
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] });
      toast.success(`Restored ${ids.length} customer(s) successfully`);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useBulkPermanentDeleteCustomers = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: customerService.bulkPermanentDeleteCustomers,
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'customers'] });
      toast.success(`Permanently deleted ${ids.length} customer(s)`);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};
