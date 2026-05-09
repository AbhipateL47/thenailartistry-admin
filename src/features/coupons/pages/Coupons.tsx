import { useState, useMemo, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Copy, Edit, Trash2, RotateCcw, AlertTriangle } from "lucide-react";
import { DataTableColumn, DataTableFilter, DataTableAction } from "@/shared/components/DataTable/types";
import { DataTable } from "@/shared/components/DataTable/DataTable";
import {
  useAdminCoupons,
  useRestoreCoupon,
  useBulkRestoreCoupons,
  useBulkPermanentDeleteCoupons,
  Coupon,
} from "@/features/coupons/hooks/useAdminCoupons";
import { formatCurrency } from "@/shared/utils/currency";
import { toast } from "@/shared/utils/toast";
import { CouponFormModal } from "@/features/coupons/components/CouponFormModal";
import { DeleteConfirmDialog } from "@/shared/components/DeleteConfirmDialog";
import { useDeleteResource } from "@/shared/hooks/useDeleteResource";

export default function Coupons() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [currentFilterState, setCurrentFilterState] = useState<any>({});
  const latestParamsRef = useRef<any>({});
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingCoupon, setDeletingCoupon] = useState<Coupon | null>(null);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [bulkDeleteCouponsList, setBulkDeleteCouponsList] = useState<Coupon[]>([]);
  const [bulkPermDeleteDialogOpen, setBulkPermDeleteDialogOpen] = useState(false);
  const [bulkPermDeleteCouponsList, setBulkPermDeleteCouponsList] = useState<Coupon[]>([]);

  const { singleDelete: deleteCoupon, bulkDelete: bulkDeleteCouponsMutation } = useDeleteResource({
    resource: "coupons",
    invalidateKeys: [["admin", "coupons"]],
    idField: "couponIds",
  });
  const { mutateAsync: restoreCoupon } = useRestoreCoupon();
  const { mutateAsync: bulkRestoreCoupons } = useBulkRestoreCoupons();
  const { mutateAsync: bulkPermanentDeleteCoupons } = useBulkPermanentDeleteCoupons();

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour12: true,
    });
  };

  const isExpired = (coupon: Coupon) => new Date() > new Date(coupon.validTill);

  const getStatusBadge = (coupon: Coupon) => {
    if (coupon.deletedAt) return <Badge variant="secondary">Deleted</Badge>;
    if (isExpired(coupon)) return <Badge variant="muted">Expired</Badge>;
    if (!coupon.isActive) return <Badge variant="secondary">Disabled</Badge>;
    return <Badge variant="success">Active</Badge>;
  };

  const columns: DataTableColumn<Coupon>[] = [
    {
      key: "code",
      header: "COUPON CODE",
      align: "center",
      sortable: true,
      cell: (coupon) => {
        const handleCopy = async () => {
          try {
            await navigator.clipboard.writeText(coupon.code);
            toast.success("Coupon code copied to clipboard");
          } catch {
            toast.error("Failed to copy coupon code");
          }
        };

        return (
          <button
            onClick={handleCopy}
            className="font-mono hover:text-primary cursor-pointer flex items-center gap-1.5 transition-colors justify-center mx-auto"
            title="Click to copy"
          >
            {coupon.code}
            <Copy className="h-3 w-3 text-muted-foreground" />
          </button>
        );
      },
    },
    {
      key: "type",
      header: "TYPE",
      align: "center",
      cell: (coupon) => (
        <Badge variant={coupon.type === "percentage" ? "default" : "outline"}>
          {coupon.type === "percentage" ? `${coupon.value}%` : formatCurrency(coupon.value)}
        </Badge>
      ),
    },
    {
      key: "discount",
      header: "DISCOUNT",
      align: "center",
      cell: (coupon) => {
        if (coupon.type === "percentage") {
          return (
            <span>
              {coupon.value}%
              {coupon.maxDiscountAmount && (
                <span className="text-xs text-muted-foreground ml-1">
                  (max {formatCurrency(coupon.maxDiscountAmount)})
                </span>
              )}
            </span>
          );
        }
        return <span>{formatCurrency(coupon.value)}</span>;
      },
    },
    {
      key: "status",
      header: "STATUS",
      align: "center",
      cell: (coupon) => getStatusBadge(coupon),
    },
    {
      key: "validTill",
      header: "VALID TILL",
      align: "center",
      sortable: true,
      cell: (coupon) => (
        <span className="text-sm">{formatDate(coupon.validTill)}</span>
      ),
    },
    {
      key: "usedCount",
      header: "USAGE",
      align: "center",
      cell: (coupon) => (
        <span className="text-sm">
          {coupon.usedCount}
          {coupon.maxTotalUses && ` / ${coupon.maxTotalUses}`}
        </span>
      ),
    },
  ];

  const filters: DataTableFilter[] = [
    {
      key: "isActive",
      label: "Status",
      type: "select",
      options: [
        { label: "All", value: "all" },
        { label: "Active", value: "true" },
        { label: "Inactive", value: "false" },
      ],
      defaultValue: "all",
    },
    {
      key: "expired",
      label: "Expired",
      type: "select",
      options: [
        { label: "All", value: "all" },
        { label: "Expired", value: "true" },
        { label: "Not Expired", value: "false" },
      ],
      defaultValue: "all",
    },
    {
      key: "deletedFilter",
      label: "Deleted Coupons",
      type: "select",
      options: [
        { label: "Active Only", value: "active" },
        { label: "All", value: "all" },
        { label: "Deleted Only", value: "deleted" },
      ],
      defaultValue: "active",
    },
  ];

  const getActions = (): DataTableAction<Coupon>[] => [
    {
      label: "Restore",
      icon: RotateCcw,
      onClick: (coupon) => restoreCoupon(coupon._id),
      variant: "outline",
      visible: (coupon) => !!coupon.deletedAt,
    },
    {
      label: "Edit",
      icon: Edit,
      onClick: (coupon) => {
        setEditingCoupon(coupon);
        setIsModalOpen(true);
      },
      variant: "ghost",
      visible: (coupon) => !coupon.deletedAt && !isExpired(coupon),
    },
    {
      label: "Delete",
      icon: Trash2,
      onClick: (coupon) => {
        setDeletingCoupon(coupon);
        setDeleteDialogOpen(true);
      },
      variant: "ghost",
      visible: (coupon) => !coupon.deletedAt,
    },
  ];

  const actions = getActions();

  const useCouponsFetcher = (params: any) => {
    const apiParams: any = {
      page: params.page || 1,
      limit: params.limit || 10,
      ...(params.search && { search: params.search }),
      ...(params.sort && params.sort.key && { sort: params.sort.key, order: params.sort.order }),
      ...(params.isActive && params.isActive !== "all" && {
        isActive: params.isActive === "true",
      }),
      ...(params.expired && params.expired !== "all" && {
        expired: params.expired,
      }),
      ...(params.deletedFilter === "all" && { deleted: "true" as const }),
      ...(params.deletedFilter === "deleted" && { deleted: "only" as const }),
    };

    latestParamsRef.current = { filters: apiParams };
    const result = useAdminCoupons(apiParams);
    return {
      data: result.data,
      isLoading: result.isLoading,
      isFetching: result.isFetching,
      isError: result.isError,
      error: result.error,
    };
  };

  useEffect(() => {
    if (latestParamsRef.current) {
      setCurrentFilterState(latestParamsRef.current);
    }
  });

  const bulkActions = useMemo(() => {
    const isDeletedOnly = latestParamsRef.current?.filters?.deleted === "only";

    if (isDeletedOnly) {
      return [
        {
          label: "Restore",
          icon: RotateCcw,
          onClick: async (coupons: Coupon[]) => {
            if (!window.confirm(`Are you sure you want to restore ${coupons.length} coupon(s)?`)) return;
            await bulkRestoreCoupons(coupons.map((c) => c._id));
          },
          variant: "outline" as const,
          minSelected: 1,
        },
        {
          label: "Permanent Delete",
          icon: AlertTriangle,
          onClick: (coupons: Coupon[]) => {
            setBulkPermDeleteCouponsList(coupons);
            setBulkPermDeleteDialogOpen(true);
          },
          variant: "destructive" as const,
          minSelected: 1,
        },
      ];
    }

    return [
      {
        label: "Delete",
        icon: Trash2,
        onClick: (coupons: Coupon[]) => {
          setBulkDeleteCouponsList(coupons);
          setBulkDeleteDialogOpen(true);
        },
        variant: "destructive" as const,
        minSelected: 1,
      },
    ];
  }, [currentFilterState, bulkRestoreCoupons, bulkPermanentDeleteCoupons]);

  return (
    <>
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between mb-6">
        <div>
          <nav className="text-sm text-muted-foreground mb-2">
            <span>Home</span>
            <span className="mx-2">/</span>
            <span className="text-foreground">Coupons</span>
          </nav>
          <h1 className="text-3xl font-semibold">Coupon Management</h1>
          <p className="text-muted-foreground mt-1">
            Create and manage discount coupons and promo codes
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            className="gap-2 bg-primary hover:bg-primary-hover"
            onClick={() => {
              setEditingCoupon(null);
              setIsModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Coupon
          </Button>
        </div>
      </div>

      <DataTable
        fetcher={useCouponsFetcher}
        columns={columns}
        filters={filters}
        defaultSort={{ key: "createdAt", order: "desc" }}
        defaultPageSize={10}
        pageSizeOptions={[5, 10, 20, 50]}
        rowActions={actions}
        selectable={true}
        getRowKey={(coupon) => coupon._id}
        urlSync={false}
        headerVariant="slate"
        bulkActions={bulkActions}
      />

      <CouponFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingCoupon(null);
        }}
        coupon={editingCoupon}
      />

      {deletingCoupon && (
        <DeleteConfirmDialog
          isOpen={deleteDialogOpen}
          onClose={() => {
            setDeleteDialogOpen(false);
            setDeletingCoupon(null);
          }}
          resourceName="coupon"
          entityLabel={deletingCoupon.code}
          onConfirm={async () => {
            await deleteCoupon(deletingCoupon._id);
          }}
        />
      )}

      {bulkDeleteCouponsList.length > 0 && (
        <DeleteConfirmDialog
          isOpen={bulkDeleteDialogOpen}
          onClose={() => {
            setBulkDeleteDialogOpen(false);
            setBulkDeleteCouponsList([]);
          }}
          resourceName="coupon"
          entityLabel={`${bulkDeleteCouponsList.length} coupon(s)`}
          entityCount={bulkDeleteCouponsList.length}
          isBulk={true}
          onConfirm={async () => {
            await bulkDeleteCouponsMutation(bulkDeleteCouponsList.map((c) => c._id));
          }}
        />
      )}

      {bulkPermDeleteDialogOpen && (
        <DeleteConfirmDialog
          isOpen={bulkPermDeleteDialogOpen}
          onClose={() => { setBulkPermDeleteDialogOpen(false); setBulkPermDeleteCouponsList([]); }}
          resourceName="coupon"
          entityLabel=""
          entityCount={bulkPermDeleteCouponsList.length}
          isBulk={true}
          onConfirm={async () => {
            await bulkPermanentDeleteCoupons(bulkPermDeleteCouponsList.map((c) => c._id));
            setBulkPermDeleteDialogOpen(false);
            setBulkPermDeleteCouponsList([]);
          }}
        />
      )}
    </>
  );
}
