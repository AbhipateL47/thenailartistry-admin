import { useQuery } from '@tanstack/react-query';
import { productService } from '@/features/products/services/product.service';

export type { AdminProduct, ProductVariant, ProductsParams, ProductsResponse } from '@/features/products/services/product.service';

export const useAdminProducts = (params: import('@/features/products/services/product.service').ProductsParams = {}) => {
  return useQuery({
    queryKey: ['admin', 'products', params],
    queryFn: ({ signal }) => productService.getProducts(params, signal),
    placeholderData: (previousData) => previousData,
  });
};
