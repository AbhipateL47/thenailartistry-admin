import apiClient from '@/api/client';

export interface Banner {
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
  couponId?: string | { _id: string; code: string; type: string; value: number };
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface BannersParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  deleted?: 'true' | 'only' | 'false';
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface CreateBannerDto {
  heading: string;
  description: string;
  couponCode?: string;
  couponId?: string | null;
  ctaText?: string;
  ctaLink?: string;
  image: string;
  imageAlt?: string;
  order?: number;
  isActive?: boolean;
  validFrom?: string;
  validTill?: string;
  placement?: 'homeHero' | 'homeMid' | 'productPage';
  ctaType?: 'link' | 'coupon';
}

export interface UpdateBannerDto extends Partial<CreateBannerDto> {}

interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const bannerService = {
  async getBanners(params?: BannersParams, signal?: AbortSignal): Promise<PaginatedResponse<Banner>> {
    const sp = new URLSearchParams();
    if (params) {
      if (params.page !== undefined) sp.set('page', String(params.page));
      if (params.limit !== undefined) sp.set('limit', String(params.limit));
      if (params.search !== undefined) sp.set('search', params.search);
      if (params.isActive !== undefined) sp.set('isActive', String(params.isActive));
      if (params.deleted !== undefined) sp.set('deleted', params.deleted);
      if (params.sort !== undefined) sp.set('sort', params.sort);
      if (params.order !== undefined) sp.set('order', params.order);
    }
    const q = sp.toString();
    const response = await apiClient.get<PaginatedResponse<Banner>>(q ? `/api/v1/admin/banners?${q}` : '/api/v1/admin/banners', { signal });
    if (!response.data.success) throw new Error('Failed to fetch banners');
    return response.data;
  },

  async getBannerById(id: string, signal?: AbortSignal): Promise<Banner> {
    const response = await apiClient.get<ApiResponse<Banner>>(`/api/v1/admin/banners/${id}`, { signal });
    if (!response.data.success) throw new Error(response.data.message || 'Failed to fetch banner');
    return response.data.data;
  },

  async createBanner(data: CreateBannerDto): Promise<Banner> {
    const response = await apiClient.post<ApiResponse<Banner>>('/api/v1/admin/banners', data);
    if (!response.data.success) throw new Error((response.data as any).message || 'Failed to create banner');
    return response.data.data;
  },

  async updateBanner(id: string, data: UpdateBannerDto): Promise<Banner> {
    const response = await apiClient.put<ApiResponse<Banner>>(`/api/v1/admin/banners/${id}`, data);
    if (!response.data.success) throw new Error(response.data.message || 'Failed to update banner');
    return response.data.data;
  },

  async deleteBanner(id: string): Promise<void> {
    const response = await apiClient.delete<ApiResponse<unknown>>(`/api/v1/admin/banners/${id}`);
    if (!response.data.success) throw new Error((response.data as any).message || 'Failed to delete banner');
  },

  async restoreBanner(id: string): Promise<Banner> {
    const response = await apiClient.post<ApiResponse<Banner>>(`/api/v1/admin/banners/${id}/restore`);
    if (!response.data.success) throw new Error(response.data.message || 'Failed to restore banner');
    return response.data.data;
  },

  async bulkRestoreBanners(saleIds: string[]): Promise<void> {
    const response = await apiClient.post<ApiResponse<unknown>>('/api/v1/admin/banners/bulk/restore', { saleIds });
    if (!response.data.success) throw new Error((response.data as any).message || 'Failed to restore banners');
  },

  async bulkPermanentDeleteBanners(saleIds: string[]): Promise<void> {
    const response = await apiClient.post<ApiResponse<unknown>>('/api/v1/admin/banners/bulk/permanent-delete', { saleIds });
    if (!response.data.success) throw new Error((response.data as any).message || 'Failed to permanently delete banners');
  },
};
