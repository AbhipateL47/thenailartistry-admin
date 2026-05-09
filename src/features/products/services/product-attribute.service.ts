import apiClient from '@/api/client';

export interface ProductAttribute {
  _id: string;
  name: string;
  slug: string;
  values: string[];
  isActive: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductAttributeDto {
  name: string;
  slug?: string;
  values: string[];
  isActive?: boolean;
  order?: number;
}

export interface UpdateProductAttributeDto {
  name?: string;
  slug?: string;
  values?: string[];
  isActive?: boolean;
  order?: number;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const productAttributeService = {
  async getProductAttributes(
    isActive?: boolean,
    signal?: AbortSignal,
  ): Promise<ProductAttribute[]> {
    const searchParams = new URLSearchParams();
    if (isActive !== undefined) searchParams.set('isActive', String(isActive));
    const query = searchParams.toString();
    const url = query
      ? `/api/v1/admin/product-attributes?${query}`
      : '/api/v1/admin/product-attributes';
    const response = await apiClient.get<ApiResponse<ProductAttribute[]>>(url, { signal });
    return response.data.data;
  },

  async getProductAttribute(id: string, signal?: AbortSignal): Promise<ProductAttribute> {
    const response = await apiClient.get<ApiResponse<ProductAttribute>>(
      `/api/v1/admin/product-attributes/${id}`,
      { signal },
    );
    return response.data.data;
  },

  async createProductAttribute(data: CreateProductAttributeDto): Promise<ProductAttribute> {
    const response = await apiClient.post<ApiResponse<ProductAttribute>>(
      '/api/v1/admin/product-attributes',
      data,
    );
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to create product attribute');
    }
    return response.data.data;
  },

  async updateProductAttribute(
    id: string,
    data: UpdateProductAttributeDto,
  ): Promise<ProductAttribute> {
    const response = await apiClient.put<ApiResponse<ProductAttribute>>(
      `/api/v1/admin/product-attributes/${id}`,
      data,
    );
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to update product attribute');
    }
    return response.data.data;
  },

  async deleteProductAttribute(id: string): Promise<void> {
    const response = await apiClient.delete<ApiResponse<unknown>>(
      `/api/v1/admin/product-attributes/${id}`,
    );
    if (!response.data.success) {
      throw new Error((response.data as any).message || 'Failed to delete product attribute');
    }
  },
};
