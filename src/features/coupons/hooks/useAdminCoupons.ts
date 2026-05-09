import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { couponService } from '@/features/coupons/services/coupon.service';
import { toast } from '@/shared/utils/toast';
import { getErrorMessage } from '@/shared/utils/errors';

export type { Coupon, CreateCouponDto, UpdateCouponDto, CouponForSelect, CouponsParams, CouponsForSelectParams } from '@/features/coupons/services/coupon.service';

export const useAdminCoupons = (params: import('@/features/coupons/services/coupon.service').CouponsParams = {}) => {
  return useQuery({
    queryKey: ['admin', 'coupons', params],
    queryFn: ({ signal }) => couponService.getCoupons(params, signal),
    placeholderData: (previousData) => previousData,
  });
};

export const useAdminCoupon = (id: string) => {
  return useQuery({
    queryKey: ['admin', 'coupons', id],
    queryFn: ({ signal }) => couponService.getCouponById(id, signal),
    enabled: !!id,
  });
};

export const useCreateCoupon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: couponService.createCoupon,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] }),
  });
};

export const useUpdateCoupon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: import('@/features/coupons/services/coupon.service').UpdateCouponDto }) =>
      couponService.updateCoupon(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons', variables.id] });
    },
  });
};

export const useDeleteCoupon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: couponService.deleteCoupon,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] }),
  });
};

export const useRestoreCoupon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: couponService.restoreCoupon,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
      toast.success('Coupon restored successfully');
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useBulkRestoreCoupons = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: couponService.bulkRestoreCoupons,
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
      toast.success(`Restored ${ids.length} coupon(s) successfully`);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useBulkPermanentDeleteCoupons = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: couponService.bulkPermanentDeleteCoupons,
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
      toast.success(`Permanently deleted ${ids.length} coupon(s)`);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error)),
  });
};

export const useCouponsForSelect = (params: import('@/features/coupons/services/coupon.service').CouponsForSelectParams = {}) => {
  return useQuery({
    queryKey: ['admin', 'coupons', 'select', params],
    queryFn: ({ signal }) => couponService.getCouponsForSelect(params, signal),
    staleTime: 30 * 1000,
  });
};
