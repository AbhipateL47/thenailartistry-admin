import apiClient from '@/api/client';

export interface Coupon {
  _id: string;
  code: string;
  name?: string | null;
  type: 'flat' | 'percentage';
  value: number;
  maxDiscountAmount?: number;
  minCartValue: number;
  maxTotalUses?: number;
  maxUsesPerUser: number;
  usedCount: number;
  validFrom: string;
  validTill: string;
  isActive: boolean;
  stackable: boolean;
  tags: string[];
  appliesTo: 'ALL' | 'PRODUCTS' | 'CATEGORIES';
  productIds?: string[];
  categoryIds?: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface CouponsParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  expired?: 'true' | 'false';
  deleted?: 'true' | 'only' | 'false';
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface CreateCouponDto {
  code: string;
  name?: string | null;
  type: 'flat' | 'percentage';
  value: number;
  maxDiscountAmount?: number;
  minCartValue?: number;
  maxTotalUses?: number;
  maxUsesPerUser?: number;
  validFrom?: string;
  validTill: string;
  isActive?: boolean;
  stackable?: boolean;
  tags?: string[];
  appliesTo?: 'ALL' | 'PRODUCTS' | 'CATEGORIES';
  productIds?: string[];
  categoryIds?: string[];
}

export interface UpdateCouponDto extends Partial<CreateCouponDto> {}

export interface CouponForSelect {
  _id: string;
  code: string;
  discountType: 'flat' | 'percentage';
  discountValue: number;
  validTill: string;
  isActive: boolean;
}

export interface CouponsForSelectParams {
  q?: string;
  limit?: number;
}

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

export const couponService = {
  async getCoupons(
    params?: CouponsParams,
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<Coupon>> {
    const searchParams = new URLSearchParams();
    if (params) {
      if (params.page !== undefined) searchParams.set('page', String(params.page));
      if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
      if (params.search !== undefined) searchParams.set('search', params.search);
      if (params.isActive !== undefined) searchParams.set('isActive', String(params.isActive));
      if (params.expired !== undefined) searchParams.set('expired', params.expired);
      if (params.deleted !== undefined) searchParams.set('deleted', params.deleted);
      if (params.sort !== undefined) searchParams.set('sort', params.sort);
      if (params.order !== undefined) searchParams.set('order', params.order);
    }
    const query = searchParams.toString();
    const url = query ? `/api/v1/admin/coupons?${query}` : '/api/v1/admin/coupons';
    const response = await apiClient.get<PaginatedResponse<Coupon>>(url, { signal });
    if (!response.data.success) {
      throw new Error('Failed to fetch coupons');
    }
    return response.data;
  },

  async getCouponById(id: string, signal?: AbortSignal): Promise<Coupon> {
    const response = await apiClient.get<ApiResponse<Coupon>>(
      `/api/v1/admin/coupons/${id}`,
      { signal },
    );
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to fetch coupon');
    }
    return response.data.data;
  },

  async createCoupon(data: CreateCouponDto): Promise<Coupon> {
    const response = await apiClient.post<ApiResponse<Coupon>>('/api/v1/admin/coupons', data);
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to create coupon');
    }
    return response.data.data;
  },

  async updateCoupon(id: string, data: UpdateCouponDto): Promise<Coupon> {
    const response = await apiClient.put<ApiResponse<Coupon>>(
      `/api/v1/admin/coupons/${id}`,
      data,
    );
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to update coupon');
    }
    return response.data.data;
  },

  async deleteCoupon(id: string): Promise<void> {
    const response = await apiClient.delete<ApiResponse<unknown>>(
      `/api/v1/admin/coupons/${id}`,
    );
    if (!response.data.success) {
      throw new Error((response.data as any).message || 'Failed to delete coupon');
    }
  },

  async restoreCoupon(id: string): Promise<Coupon> {
    const response = await apiClient.post<ApiResponse<Coupon>>(
      `/api/v1/admin/coupons/${id}/restore`,
    );
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to restore coupon');
    }
    return response.data.data;
  },

  async bulkRestoreCoupons(couponIds: string[]): Promise<void> {
    const response = await apiClient.post<ApiResponse<unknown>>(
      '/api/v1/admin/coupons/bulk/restore',
      { couponIds },
    );
    if (!response.data.success) {
      throw new Error((response.data as any).message || 'Failed to restore coupons');
    }
  },

  async bulkPermanentDeleteCoupons(couponIds: string[]): Promise<void> {
    const response = await apiClient.post<ApiResponse<unknown>>(
      '/api/v1/admin/coupons/bulk/permanent-delete',
      { couponIds },
    );
    if (!response.data.success) {
      throw new Error((response.data as any).message || 'Failed to permanently delete coupons');
    }
  },

  async getCouponsForSelect(
    params?: CouponsForSelectParams,
    signal?: AbortSignal,
  ): Promise<CouponForSelect[]> {
    const searchParams = new URLSearchParams();
    if (params) {
      if (params.q !== undefined) searchParams.set('q', params.q);
      if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
    }
    const query = searchParams.toString();
    const url = query
      ? `/api/v1/admin/coupons/select?${query}`
      : '/api/v1/admin/coupons/select';
    const response = await apiClient.get<ApiResponse<CouponForSelect[]>>(url, { signal });
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to fetch coupons for select');
    }
    return response.data.data;
  },
};
