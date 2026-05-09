import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productAttributeService } from '@/features/products/services/product-attribute.service';
import { getErrorMessage } from '@/shared/utils/errors';
import { toast } from '@/shared/utils/toast';

export { getErrorMessage };
export type { ProductAttribute, CreateProductAttributeDto, UpdateProductAttributeDto } from '@/features/products/services/product-attribute.service';

export const useAdminProductAttributes = (isActive?: boolean, signal?: AbortSignal) => {
  return useQuery({
    queryKey: ['admin', 'productAttributes', isActive],
    queryFn: () => productAttributeService.getProductAttributes(isActive, signal),
  });
};

export const useAdminProductAttribute = (id: string, signal?: AbortSignal) => {
  return useQuery({
    queryKey: ['admin', 'productAttributes', id],
    queryFn: () => productAttributeService.getProductAttribute(id, signal),
    enabled: !!id,
  });
};

export const useCreateProductAttribute = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: productAttributeService.createProductAttribute,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'productAttributes'] });
      toast.success('Product attribute created successfully');
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useUpdateProductAttribute = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: import('@/features/products/services/product-attribute.service').UpdateProductAttributeDto }) =>
      productAttributeService.updateProductAttribute(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'productAttributes'] });
      toast.success('Product attribute updated successfully');
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useDeleteProductAttribute = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: productAttributeService.deleteProductAttribute,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'productAttributes'] });
      toast.success('Product attribute deleted successfully');
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};
