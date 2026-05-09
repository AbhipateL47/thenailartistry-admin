import apiClient from '@/api/client';

export interface AuditLog {
  _id: string;
  actorId: string;
  actorRole: string;
  operation: string;
  action: string;
  collectionName: string;
  documentId: string | string[];
  before: unknown;
  after: unknown;
  ip: string;
  createdAt: string;
  deletedAt?: string;
}

export interface AuditLogsParams {
  page?: number;
  limit?: number;
  actorRole?: string;
  action?: string;
  collectionName?: string;
  startDate?: string;
  endDate?: string;
  deleted?: 'true' | 'only' | 'false';
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface AuditLogsResponse {
  success: boolean;
  data: AuditLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export const auditLogService = {
  async getAuditLogs(
    params?: AuditLogsParams,
    signal?: AbortSignal,
  ): Promise<AuditLogsResponse> {
    const searchParams = new URLSearchParams();
    if (params) {
      if (params.page !== undefined) searchParams.set('page', String(params.page));
      if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
      if (params.actorRole !== undefined) searchParams.set('actorRole', params.actorRole);
      if (params.action !== undefined) searchParams.set('action', params.action);
      if (params.collectionName !== undefined)
        searchParams.set('collectionName', params.collectionName);
      if (params.startDate !== undefined) searchParams.set('startDate', params.startDate);
      if (params.endDate !== undefined) searchParams.set('endDate', params.endDate);
      if (params.deleted !== undefined) searchParams.set('deleted', params.deleted);
      if (params.sort !== undefined) searchParams.set('sort', params.sort);
      if (params.order !== undefined) searchParams.set('order', params.order);
    }
    const query = searchParams.toString();
    const url = query ? `/api/v1/admin/audit-logs?${query}` : '/api/v1/admin/audit-logs';
    const response = await apiClient.get<AuditLogsResponse>(url, { signal });

    return {
      success: response.data.success ?? true,
      data: response.data.data ?? [],
      pagination: response.data.pagination ?? {
        page: 1,
        limit: 20,
        total: 0,
        pages: 0,
      },
    };
  },
};
