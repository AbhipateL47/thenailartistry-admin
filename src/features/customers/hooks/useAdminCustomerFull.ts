import { useQuery } from '@tanstack/react-query';
import { customerService, AdminCustomerFull } from '../services/customer.service';

export const useAdminCustomerFull = (customerId: string) =>
  useQuery<AdminCustomerFull>({
    queryKey: ['admin', 'customers', customerId, 'full'],
    queryFn: ({ signal }) => customerService.getCustomerFull(customerId, signal),
    enabled: !!customerId,
  });
