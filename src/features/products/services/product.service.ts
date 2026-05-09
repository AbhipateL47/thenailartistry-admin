import apiClient from '@/api/client';

export interface ProductVariant {
  sku: string;
  price: number;
  mrp: number;
  stock: number;
  attributes?: Record<string, string>;
  images?: string[];
}

export interface AdminProduct {
  _id: string;
  productCode: string;
  title: string;
  slug: string;
  name: string;
  description?: string;
  shortDescription?: string;
  categoryIds?: string[];
  tags?: string[];
  variants: ProductVariant[];
  primaryImage?: string;
  gallery?: string[];
  ratingAvg?: number;
  ratingCount?: number;
  isFeatured: boolean;
  isOnSale: boolean;
  salePercent?: number;
  status?: 'active' | 'inactive';
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductsParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  isFeatured?: boolean;
  isOnSale?: boolean;
  includeDeleted?: 'true' | 'only';
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface ProductsResponse {
  success: boolean;
  data: AdminProduct[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface CreateProductData {
  title: string;
  name: string;
  description?: string;
  shortDescription?: string;
  categoryIds?: string[];
  tags?: string[];
  variants?: {
    sku?: string;
    price: number;
    mrp?: number;
    stock?: number;
    attributes?: Record<string, string>;
    images?: string[];
  }[];
  primaryImage?: string;
  gallery?: string[];
  isFeatured?: boolean;
  isOnSale?: boolean;
  salePercent?: number;
}

export interface UpdateProductData extends CreateProductData {}

export interface UpdateProductStatusData {
  isFeatured?: boolean;
  isOnSale?: boolean;
  salePercent?: number;
}

export interface ExportProductsParams {
  fileName: string;
  format: 'csv' | 'xlsx';
  scope: 'current' | 'custom';
  filters?: Record<string, unknown>;
  search?: string;
  sort?: { key: string; order: 'asc' | 'desc' };
  dateRange?: { start: string; end: string };
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const productService = {
  async getProducts(params?: ProductsParams, signal?: AbortSignal): Promise<ProductsResponse> {
    const searchParams = new URLSearchParams();
    if (params) {
      if (params.page !== undefined) searchParams.set('page', String(params.page));
      if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
      if (params.search !== undefined) searchParams.set('search', params.search);
      if (params.status !== undefined) searchParams.set('status', params.status);
      if (params.isFeatured !== undefined) searchParams.set('isFeatured', String(params.isFeatured));
      if (params.isOnSale !== undefined) searchParams.set('isOnSale', String(params.isOnSale));
      if (params.includeDeleted !== undefined) searchParams.set('includeDeleted', params.includeDeleted);
      if (params.sort !== undefined) searchParams.set('sort', params.sort);
      if (params.order !== undefined) searchParams.set('order', params.order);
    }

    const query = searchParams.toString();
    const url = query ? `/api/v1/admin/products?${query}` : '/api/v1/admin/products';
    const response = await apiClient.get<ProductsResponse>(url, { signal });
    if (!response.data.success) {
      throw new Error('Failed to fetch products');
    }
    return response.data;
  },

  async getProductByCode(productCode: string, signal?: AbortSignal): Promise<AdminProduct> {
    const response = await apiClient.get<ApiResponse<AdminProduct>>(
      `/api/v1/admin/products/code/${productCode}`,
      { signal },
    );
    return response.data.data;
  },

  async createProduct(data: CreateProductData): Promise<AdminProduct> {
    const response = await apiClient.post<ApiResponse<AdminProduct>>('/api/v1/admin/products', data);
    if (!response.data.success) {
      throw new Error((response.data as any).message || 'Failed to create product');
    }
    return response.data.data;
  },

  async updateProduct(productId: string, data: UpdateProductData): Promise<AdminProduct> {
    const response = await apiClient.put<ApiResponse<AdminProduct>>(
      `/api/v1/admin/products/${productId}`,
      data,
    );
    if (!response.data.success) {
      throw new Error((response.data as any).message || 'Failed to update product');
    }
    return response.data.data;
  },

  async updateProductByCode(productCode: string, data: UpdateProductData): Promise<AdminProduct> {
    const response = await apiClient.put<ApiResponse<AdminProduct>>(
      `/api/v1/admin/products/code/${productCode}`,
      data,
    );
    if (!response.data.success) {
      throw new Error((response.data as any).message || 'Failed to update product');
    }
    return response.data.data;
  },

  async deleteProduct(productId: string): Promise<void> {
    const response = await apiClient.delete<ApiResponse<unknown>>(
      `/api/v1/admin/products/${productId}`,
    );
    if (!response.data.success) {
      throw new Error((response.data as any).message || 'Failed to delete product');
    }
  },

  async updateProductStatus(
    productId: string,
    data: UpdateProductStatusData,
  ): Promise<AdminProduct> {
    const response = await apiClient.patch<ApiResponse<AdminProduct>>(
      `/api/v1/admin/products/${productId}/status`,
      data,
    );
    if (!response.data.success) {
      throw new Error((response.data as any).message || 'Failed to update product status');
    }
    return response.data.data;
  },

  async exportProducts(params: ExportProductsParams): Promise<Blob> {
    const response = await apiClient.post(
      '/api/v1/admin/products/export',
      params,
      { responseType: 'blob' },
    );
    return response.data as Blob;
  },
};
