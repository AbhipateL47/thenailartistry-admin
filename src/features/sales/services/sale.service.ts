import apiClient from '@/api/client';

export interface Sale {
  _id: string;
  heading: string;
  description: string;
  couponCode?: string;
  ctaText: string;
  ctaLink: string;
  image: string;
  imageAlt?: string;
  order: number;
  isActive: boolean;
  validFrom: string;
  validTill?: string;
  placement?: 'homeHero' | 'homeMid' | 'productPage';
  ctaType?: 'link' | 'coupon';
  couponId?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface SalesParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  deleted?: 'true' | 'only' | 'false';
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface CreateSaleDto {
  heading: string;
  description: string;
  couponCode?: string;
  ctaText?: string;
  ctaLink?: string;
  image: string;
  imageAlt?: string;
  order?: number;
  isActive?: boolean;
  validFrom?: string;
  validTill?: string;
}

export interface UpdateSaleDto extends Partial<CreateSaleDto> {}

interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const saleService = {
  async getSales(
    params?: SalesParams,
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<Sale>> {
    const searchParams = new URLSearchParams();
    if (params) {
      if (params.page !== undefined) searchParams.set('page', String(params.page));
      if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
      if (params.search !== undefined) searchParams.set('search', params.search);
      if (params.isActive !== undefined) searchParams.set('isActive', String(params.isActive));
      if (params.deleted !== undefined) searchParams.set('deleted', params.deleted);
      if (params.sort !== undefined) searchParams.set('sort', params.sort);
      if (params.order !== undefined) searchParams.set('order', params.order);
    }
    const query = searchParams.toString();
    const url = query ? `/api/v1/admin/sales?${query}` : '/api/v1/admin/sales';
    const response = await apiClient.get<PaginatedResponse<Sale>>(url, { signal });
    if (!response.data.success) {
      throw new Error('Failed to fetch sales');
    }
    return response.data;
  },

  async getSaleById(id: string, signal?: AbortSignal): Promise<Sale> {
    const response = await apiClient.get<ApiResponse<Sale>>(
      `/api/v1/admin/sales/${id}`,
      { signal },
    );
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to fetch sale');
    }
    return response.data.data;
  },

  async createSale(data: CreateSaleDto): Promise<Sale> {
    const response = await apiClient.post<ApiResponse<Sale>>('/api/v1/admin/sales', data);
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to create sale');
    }
    return response.data.data;
  },

  async updateSale(id: string, data: UpdateSaleDto): Promise<Sale> {
    const response = await apiClient.put<ApiResponse<Sale>>(
      `/api/v1/admin/sales/${id}`,
      data,
    );
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to update sale');
    }
    return response.data.data;
  },

  async deleteSale(id: string): Promise<void> {
    const response = await apiClient.delete<ApiResponse<unknown>>(
      `/api/v1/admin/sales/${id}`,
    );
    if (!response.data.success) {
      throw new Error((response.data as any).message || 'Failed to delete sale');
    }
  },

  async restoreSale(id: string): Promise<Sale> {
    const response = await apiClient.patch<ApiResponse<Sale>>(
      `/api/v1/admin/sales/${id}/restore`,
    );
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to restore sale');
    }
    return response.data.data;
  },
};
