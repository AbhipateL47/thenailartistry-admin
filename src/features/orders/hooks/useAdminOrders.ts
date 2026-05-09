import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { orderService } from '@/features/orders/services/order.service';
import { toast } from '@/shared/utils/toast';
import { getErrorMessage } from '@/shared/utils/errors';

export type { AdminOrder, OrdersParams } from '@/features/orders/services/order.service';

export const useAdminOrders = (params: import('@/features/orders/services/order.service').OrdersParams = {}) => {
  return useQuery({
    queryKey: ['admin', 'orders', params],
    queryFn: ({ signal }) => orderService.getOrders(params, signal),
    placeholderData: (previousData) => previousData,
  });
};

export const useBulkRestoreOrders = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: orderService.bulkRestoreOrders,
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      toast.success(`Restored ${ids.length} order(s) successfully`);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useBulkPermanentDeleteOrders = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: orderService.bulkPermanentDeleteOrders,
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      toast.success(`Permanently deleted ${ids.length} order(s)`);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};
