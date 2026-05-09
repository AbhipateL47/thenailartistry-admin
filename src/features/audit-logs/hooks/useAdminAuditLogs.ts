import { useQuery } from '@tanstack/react-query';
import { auditLogService } from '@/features/audit-logs/services/audit-log.service';

export type { AuditLog, AuditLogsParams, AuditLogsResponse } from '@/features/audit-logs/services/audit-log.service';

export const useAdminAuditLogs = (params: import('@/features/audit-logs/services/audit-log.service').AuditLogsParams = {}) => {
  return useQuery({
    queryKey: ['admin', 'auditLogs', params],
    queryFn: ({ signal }) => auditLogService.getAuditLogs(params, signal),
    placeholderData: (previousData) => previousData,
  });
};
