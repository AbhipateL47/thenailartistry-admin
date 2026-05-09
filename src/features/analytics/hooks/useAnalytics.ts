import { useQuery } from '@tanstack/react-query';
import { analyticsService, AnalyticsParams } from '@/features/analytics/services/analytics.service';

export type { AnalyticsOverview, GeographyData, KpiMetric } from '@/features/analytics/services/analytics.service';

export const useAnalyticsOverview = (params: AnalyticsParams = {}) => {
  return useQuery({
    queryKey: ['admin', 'analytics', 'overview', params],
    queryFn: () => analyticsService.getOverview(params),
    staleTime: 5 * 60 * 1000,
  });
};

export const useAnalyticsGeography = (params: AnalyticsParams = {}) => {
  return useQuery({
    queryKey: ['admin', 'analytics', 'geography', params],
    queryFn: () => analyticsService.getGeography(params),
    staleTime: 5 * 60 * 1000,
  });
};
