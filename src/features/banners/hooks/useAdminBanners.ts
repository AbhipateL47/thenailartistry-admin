import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bannerService } from '@/features/banners/services/banner.service';
import { toast } from '@/shared/utils/toast';
import { getErrorMessage } from '@/shared/utils/errors';

export type { Banner, BannersParams, CreateBannerDto, UpdateBannerDto } from '@/features/banners/services/banner.service';

export const useAdminBanners = (params: import('@/features/banners/services/banner.service').BannersParams = {}) => {
  return useQuery({
    queryKey: ['admin', 'banners', params],
    queryFn: ({ signal }) => bannerService.getBanners(params, signal),
    placeholderData: (previousData) => previousData,
  });
};

export const useAdminBanner = (id: string) => {
  return useQuery({
    queryKey: ['admin', 'banners', id],
    queryFn: ({ signal }) => bannerService.getBannerById(id, signal),
    enabled: !!id,
  });
};

export const useCreateBanner = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bannerService.createBanner,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] }),
  });
};

export const useUpdateBanner = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: import('@/features/banners/services/banner.service').UpdateBannerDto }) =>
      bannerService.updateBanner(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'banners', variables.id] });
    },
  });
};

export const useDeleteBanner = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bannerService.deleteBanner,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] }),
  });
};

export const useRestoreBanner = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bannerService.restoreBanner,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] });
      toast.success('Banner restored successfully');
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useBulkRestoreBanners = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bannerService.bulkRestoreBanners,
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] });
      toast.success(`Restored ${ids.length} banner(s) successfully`);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useBulkPermanentDeleteBanners = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bannerService.bulkPermanentDeleteBanners,
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] });
      toast.success(`Permanently deleted ${ids.length} banner(s)`);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};
