import apiClient from '@/api/client';

export interface AdminCustomer {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  profileImage?: string;
  role: 'customer' | 'admin' | 'manager';
  isEmailVerified: boolean;
  addresses?: {
    label?: string;
    name?: string;
    phone?: string;
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
    isDefault?: boolean;
  }[];
  wishlist?: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface CustomersParams {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
  order?: 'asc' | 'desc';
  isEmailVerified?: boolean;
  deleted?: 'true' | 'only';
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

export interface WishlistProduct {
  _id: string;
  name: string;
  title: string;
  primaryImage?: string;
  productCode: string;
  slug: string;
  variants?: { price: number; mrp: number; stock: number; sku: string }[];
  isOnSale?: boolean;
  salePercent?: number;
}

export interface CustomerOrder {
  _id: string;
  orderNumber: string;
  status: string;
  grandTotal: number;
  createdAt: string;
  items: { title: string; qty: number; image?: string }[];
  payment?: { method?: string; status?: string };
}

export interface AdminCustomerFull extends AdminCustomer {
  orders: CustomerOrder[];
  wishlist: WishlistProduct[];
}

export const customerService = {
  async getCustomers(
    params?: CustomersParams,
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<AdminCustomer>> {
    const searchParams = new URLSearchParams();
    if (params) {
      if (params.page !== undefined) searchParams.set('page', String(params.page));
      if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
      if (params.search !== undefined) searchParams.set('search', params.search);
      if (params.sort !== undefined) searchParams.set('sort', params.sort);
      if (params.order !== undefined) searchParams.set('order', params.order);
      if (params.isEmailVerified !== undefined)
        searchParams.set('isEmailVerified', String(params.isEmailVerified));
      if (params.deleted !== undefined) searchParams.set('deleted', params.deleted);
    }
    const query = searchParams.toString();
    const url = query ? `/api/v1/admin/customers?${query}` : '/api/v1/admin/customers';
    const response = await apiClient.get<PaginatedResponse<AdminCustomer>>(url, { signal });
    if (!response.data.success) {
      throw new Error('Failed to fetch customers');
    }
    return response.data;
  },

  async restoreCustomer(customerId: string): Promise<void> {
    const response = await apiClient.post<{ success: boolean; message?: string }>(
      `/api/v1/admin/customers/${customerId}/restore`,
    );
    if (!response.data.success) throw new Error(response.data.message || 'Failed to restore customer');
  },

  async bulkRestoreCustomers(customerIds: string[]): Promise<void> {
    const response = await apiClient.post<{ success: boolean; message?: string }>(
      '/api/v1/admin/customers/bulk/restore',
      { customerIds },
    );
    if (!response.data.success) throw new Error(response.data.message || 'Failed to restore customers');
  },

  async bulkPermanentDeleteCustomers(customerIds: string[]): Promise<void> {
    const response = await apiClient.post<{ success: boolean; message?: string }>(
      '/api/v1/admin/customers/bulk/permanent-delete',
      { customerIds },
    );
    if (!response.data.success) throw new Error(response.data.message || 'Failed to permanently delete customers');
  },

  async getCustomerFull(customerId: string, signal?: AbortSignal): Promise<AdminCustomerFull> {
    const response = await apiClient.get<{ success: boolean; data: AdminCustomerFull }>(
      `/api/v1/admin/customers/${customerId}/full`,
      { signal },
    );
    if (!response.data.success) throw new Error('Failed to fetch customer details');
    return response.data.data;
  },
};
