import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { saleService } from '@/features/sales/services/sale.service';

export type { Sale, SalesParams, CreateSaleDto, UpdateSaleDto } from '@/features/sales/services/sale.service';

export const useAdminSales = (params: import('@/features/sales/services/sale.service').SalesParams = {}) => {
  return useQuery({
    queryKey: ['admin', 'sales', params],
    queryFn: ({ signal }) => saleService.getSales(params, signal),
    placeholderData: (previousData) => previousData,
  });
};

export const useAdminSale = (id: string) => {
  return useQuery({
    queryKey: ['admin', 'sales', id],
    queryFn: ({ signal }) => saleService.getSaleById(id, signal),
    enabled: !!id,
  });
};

export const useCreateSale = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saleService.createSale,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'sales'] }),
  });
};

export const useUpdateSale = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: import('@/features/sales/services/sale.service').UpdateSaleDto }) =>
      saleService.updateSale(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'sales'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'sales', variables.id] });
    },
  });
};

export const useDeleteSale = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saleService.deleteSale,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'sales'] }),
  });
};

export const useRestoreSale = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saleService.restoreSale,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'sales'] }),
  });
};
