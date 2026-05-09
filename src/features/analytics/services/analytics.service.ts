import apiClient from '@/api/client';

export interface KpiMetric {
  current: number;
  growth: number;
}

export interface AnalyticsOverview {
  period: number;
  kpis: {
    revenue: KpiMetric;
    orders: KpiMetric & { total: number };
    customers: KpiMetric & { total: number };
    aov: KpiMetric;
    discountTotal: number;
  };
  revenueTrend: { date: string; revenue: number; orders: number }[];
  orderStatus: Record<string, number>;
  paymentMethods: { method: string; count: number; revenue: number }[];
  recentOrders: {
    _id: string;
    orderNumber: string;
    customer: string;
    status: string;
    total: number;
    paymentMethod: string;
    createdAt: string;
  }[];
  topProducts: {
    _id: string;
    title: string;
    image?: string;
    qty: number;
    revenue: number;
    orders: number;
    productCode?: string;
    slug?: string;
  }[];
}

export interface GeographyData {
  state: string;
  orders: number;
  revenue: number;
}

export interface AnalyticsParams {
  period?: number;
  startDate?: string;
  endDate?: string;
}

export const analyticsService = {
  async getOverview(params: AnalyticsParams = {}): Promise<AnalyticsOverview> {
    const sp = new URLSearchParams();
    if (params.startDate && params.endDate) {
      sp.set('startDate', params.startDate);
      sp.set('endDate', params.endDate);
    } else {
      sp.set('period', String(params.period ?? 30));
    }
    const response = await apiClient.get(`/api/v1/admin/analytics/overview?${sp.toString()}`);
    return response.data.data;
  },

  async getGeography(params: AnalyticsParams = {}): Promise<GeographyData[]> {
    const sp = new URLSearchParams();
    if (params.startDate && params.endDate) {
      sp.set('startDate', params.startDate);
      sp.set('endDate', params.endDate);
    } else {
      sp.set('period', String(params.period ?? 30));
    }
    const response = await apiClient.get(`/api/v1/admin/analytics/geography?${sp.toString()}`);
    return response.data.data;
  },
};
