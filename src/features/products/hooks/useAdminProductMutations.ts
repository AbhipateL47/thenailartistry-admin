import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { productService } from '@/features/products/services/product.service';
import { getErrorMessage } from '@/shared/utils/errors';

export { getErrorMessage };
export type { AdminProduct, CreateProductData, UpdateProductData, UpdateProductStatusData } from '@/features/products/services/product.service';

export const useCreateProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: productService.createProduct,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'products'] }),
  });
};

export const useUpdateProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, data }: { productId: string; data: import('@/features/products/services/product.service').UpdateProductData }) =>
      productService.updateProduct(productId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'products'] }),
  });
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: productService.deleteProduct,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'products'] }),
  });
};

export const useUpdateProductStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, data }: { productId: string; data: import('@/features/products/services/product.service').UpdateProductStatusData }) =>
      productService.updateProductStatus(productId, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'products'] }),
  });
};

export const useAdminProductByCode = (productCode: string) => {
  return useQuery({
    queryKey: ['admin', 'products', 'code', productCode],
    queryFn: () => productService.getProductByCode(productCode),
    enabled: !!productCode && /^[A-Z0-9]{5}$/.test(productCode),
  });
};

export const useUpdateProductByCode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ productCode, data }: { productCode: string; data: import('@/features/products/services/product.service').UpdateProductData }) =>
      productService.updateProductByCode(productCode, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'products'] }),
  });
};
