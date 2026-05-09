import { useQuery } from '@tanstack/react-query';
import { orderService } from '@/features/orders/services/order.service';

export type { AdminOrderDetails, OrderItem, ShippingAddress, PaymentInfo } from '@/features/orders/services/order.service';

export const useAdminOrderDetails = (orderId: string) => {
  return useQuery({
    queryKey: ['admin', 'orders', orderId],
    queryFn: ({ signal }) => orderService.getOrderDetails(orderId, signal),
    enabled: !!orderId,
  });
};
