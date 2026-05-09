import { useMutation, useQueryClient } from '@tanstack/react-query';
import { orderService } from '@/features/orders/services/order.service';
import { getErrorMessage } from '@/shared/utils/errors';

export { getErrorMessage };
export { getErrorMessage as getOrderStatusErrorMessage };
export type { UpdateOrderStatusData, UpdateTrackingData } from '@/features/orders/services/order.service';

export const useUpdateOrderStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, data }: { orderId: string; data: import('@/features/orders/services/order.service').UpdateOrderStatusData }) =>
      orderService.updateOrderStatus(orderId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders', variables.orderId] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    },
  });
};

export const useUpdateOrderTracking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, data }: { orderId: string; data: import('@/features/orders/services/order.service').UpdateTrackingData }) =>
      orderService.updateOrderTracking(orderId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders', variables.orderId] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    },
  });
};
