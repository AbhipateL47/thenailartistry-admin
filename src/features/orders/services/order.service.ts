import apiClient from '@/api/client';

export interface AdminOrder {
  _id: string;
  orderNumber: string;
  userId?: { _id: string; name: string; email: string };
  guestEmail?: string;
  grandTotal: number;
  status: 'PLACED' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
  payment?: { status: string };
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  _id?: string;
  productId: string;
  productCode?: string;
  slug?: string;
  variantSku?: string;
  title: string;
  qty: number;
  unitPrice: number;
  totalPrice: number;
  image?: string;
}

export interface ShippingAddress {
  name?: string;
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  phone?: string;
}

export interface PaymentInfo {
  provider?: string;
  providerPaymentId?: string;
  method?: string;
  amount?: number;
  status?: string;
  rawResponse?: unknown;
}

export interface AdminOrderDetails {
  _id: string;
  orderNumber: string;
  userId?: { _id: string; name: string; email: string };
  guestEmail?: string;
  guestPhone?: string;
  items: OrderItem[];
  shippingAddress?: ShippingAddress;
  billingAddress?: ShippingAddress;
  subTotal: number;
  shippingFee: number;
  discount: number;
  tax: number;
  grandTotal: number;
  status: 'PLACED' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
  payment?: PaymentInfo;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  paidAt?: string;
  cancelledAt?: string;
  refundStatus?: string;
  shippedAt?: string;
  deliveredAt?: string;
  tracking?: {
    courier?: string;
    trackingId?: string;
    trackingUrl?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface OrdersParams {
  page?: number;
  limit?: number;
  status?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  search?: string;
  sort?: string;
  order?: 'asc' | 'desc';
  deleted?: 'true' | 'only';
}

export interface UpdateOrderStatusData {
  status: 'SHIPPED' | 'DELIVERED';
}

export interface UpdateTrackingData {
  courier: string;
  trackingId: string;
  trackingUrl?: string;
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

export const orderService = {
  async getOrders(
    params?: OrdersParams,
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<AdminOrder>> {
    const searchParams = new URLSearchParams();
    if (params) {
      if (params.page !== undefined) searchParams.set('page', String(params.page));
      if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
      if (params.status !== undefined) searchParams.set('status', params.status);
      if (params.paymentStatus !== undefined) searchParams.set('paymentStatus', params.paymentStatus);
      if (params.paymentMethod !== undefined) searchParams.set('paymentMethod', params.paymentMethod);
      if (params.search !== undefined) searchParams.set('search', params.search);
      if (params.sort !== undefined) searchParams.set('sort', params.sort);
      if (params.order !== undefined) searchParams.set('order', params.order);
      if (params.deleted !== undefined) searchParams.set('deleted', params.deleted);
    }
    const query = searchParams.toString();
    const url = query ? `/api/v1/admin/orders?${query}` : '/api/v1/admin/orders';
    const response = await apiClient.get<PaginatedResponse<AdminOrder>>(url, { signal });
    if (!response.data.success) {
      throw new Error('Failed to fetch orders');
    }
    return response.data;
  },

  async getOrderDetails(orderId: string, signal?: AbortSignal): Promise<AdminOrderDetails> {
    const response = await apiClient.get<ApiResponse<AdminOrderDetails>>(
      `/api/v1/admin/orders/${orderId}`,
      { signal },
    );
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to fetch order details');
    }
    return response.data.data;
  },

  async updateOrderStatus(
    orderId: string,
    data: UpdateOrderStatusData,
  ): Promise<{ orderId: string; orderNumber: string; status: string; shippedAt?: string; deliveredAt?: string }> {
    const response = await apiClient.put<
      ApiResponse<{ orderId: string; orderNumber: string; status: string; shippedAt?: string; deliveredAt?: string }>
    >(`/api/v1/admin/orders/${orderId}/status`, data);
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to update order status');
    }
    return response.data.data;
  },

  async updateOrderTracking(
    orderId: string,
    data: UpdateTrackingData,
  ): Promise<{ orderId: string; orderNumber: string; tracking: { courier: string; trackingId: string; trackingUrl?: string } }> {
    const response = await apiClient.put<
      ApiResponse<{ orderId: string; orderNumber: string; tracking: { courier: string; trackingId: string; trackingUrl?: string } }>
    >(`/api/v1/admin/orders/${orderId}/tracking`, data);
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to update order tracking');
    }
    return response.data.data;
  },

  async bulkRestoreOrders(orderIds: string[]): Promise<void> {
    const response = await apiClient.post<ApiResponse<unknown>>('/api/v1/admin/orders/bulk/restore', { orderIds });
    if (!response.data.success) throw new Error((response.data as any).message || 'Failed to restore orders');
  },

  async bulkPermanentDeleteOrders(orderIds: string[]): Promise<void> {
    const response = await apiClient.post<ApiResponse<unknown>>('/api/v1/admin/orders/bulk/permanent-delete', { orderIds });
    if (!response.data.success) throw new Error((response.data as any).message || 'Failed to permanently delete orders');
  },
};
