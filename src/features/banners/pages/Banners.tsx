import { useState, useMemo, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, RotateCcw, AlertTriangle, Image as ImageIcon } from "lucide-react";
import { DataTableColumn, DataTableFilter, DataTableAction } from "@/shared/components/DataTable/types";
import { DataTable } from "@/shared/components/DataTable/DataTable";
import {
  useAdminBanners,
  useRestoreBanner,
  useBulkRestoreBanners,
  useBulkPermanentDeleteBanners,
  Banner,
} from "@/features/banners/hooks/useAdminBanners";
import { BannerFormModal } from "@/features/banners/components/BannerFormModal";
import { DeleteConfirmDialog } from "@/shared/components/DeleteConfirmDialog";
import { useDeleteResource } from "@/shared/hooks/useDeleteResource";
import { formatDateIST } from "@/shared/utils/dateFormat";

export default function Banners() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [currentFilterState, setCurrentFilterState] = useState<any>({});
  const latestParamsRef = useRef<any>({});
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingBanner, setDeletingBanner] = useState<Banner | null>(null);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [bulkDeleteBannersList, setBulkDeleteBannersList] = useState<Banner[]>([]);
  const [bulkPermDeleteDialogOpen, setBulkPermDeleteDialogOpen] = useState(false);
  const [bulkPermDeleteBannersList, setBulkPermDeleteBannersList] = useState<Banner[]>([]);

  const { singleDelete: deleteBanner, bulkDelete: bulkDeleteBannersMutation } = useDeleteResource({
    resource: "banners",
    invalidateKeys: [["admin", "banners"]],
    idField: "saleIds",
  });
  const { mutateAsync: restoreBanner } = useRestoreBanner();
  const { mutateAsync: bulkRestoreBanners } = useBulkRestoreBanners();
  const { mutateAsync: bulkPermanentDeleteBanners } = useBulkPermanentDeleteBanners();

  const isExpired = (banner: Banner) => {
    if (!banner.validTill) return false;
    return new Date() > new Date(banner.validTill);
  };

  const getStatusBadge = (banner: Banner) => {
    if (banner.deletedAt) return <Badge variant="secondary">Deleted</Badge>;
    if (isExpired(banner)) return <Badge variant="muted">Expired</Badge>;
    if (!banner.isActive) return <Badge variant="secondary">Disabled</Badge>;
    return <Badge variant="success">Active</Badge>;
  };

  const columns: DataTableColumn<Banner>[] = [
    {
      key: "image",
      header: "IMAGE",
      align: "center",
      cell: (banner) => (
        <div className="flex items-center justify-center">
          {banner.image ? (
            <img
              src={banner.image}
              alt={banner.imageAlt || banner.heading}
              className="w-16 h-16 object-cover rounded-lg border border-gray-200"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
                (e.target as HTMLImageElement).nextElementSibling?.classList.remove("hidden");
              }}
            />
          ) : null}
          <ImageIcon className={`h-8 w-8 text-muted-foreground ${banner.image ? "hidden" : ""}`} />
        </div>
      ),
    },
    {
      key: "heading",
      header: "HEADING",
      align: "left",
      sortable: true,
      cell: (banner) => (
        <div className="max-w-xs">
          <p className="font-medium truncate">{banner.heading}</p>
          <p className="text-xs text-muted-foreground line-clamp-2">{banner.description}</p>
        </div>
      ),
    },
    {
      key: "couponCode",
      header: "COUPON",
      align: "center",
      cell: (banner) =>
        banner.couponCode ? (
          <Badge variant="outline" className="font-mono">{banner.couponCode}</Badge>
        ) : (
          <span className="text-muted-foreground text-sm">—</span>
        ),
    },
    {
      key: "ctaText",
      header: "CTA",
      align: "center",
      cell: (banner) => (
        <div className="text-sm">
          <p className="font-medium">{banner.ctaText}</p>
          <p className="text-xs text-muted-foreground truncate max-w-[100px]">{banner.ctaLink}</p>
        </div>
      ),
    },
    {
      key: "order",
      header: "ORDER",
      align: "center",
      sortable: true,
      cell: (banner) => <span className="text-sm font-medium">{banner.order}</span>,
    },
    {
      key: "status",
      header: "STATUS",
      align: "center",
      cell: (banner) => getStatusBadge(banner),
    },
    {
      key: "validTill",
      header: "VALID TILL",
      align: "center",
      sortable: true,
      cell: (banner) =>
        banner.validTill ? (
          <span className="text-sm">{formatDateIST(banner.validTill)}</span>
        ) : (
          <span className="text-muted-foreground text-sm">No expiry</span>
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
      key: "deletedFilter",
      label: "Deleted Banners",
      type: "select",
      options: [
        { label: "Active Only", value: "active" },
        { label: "All", value: "all" },
        { label: "Deleted Only", value: "deleted" },
      ],
      defaultValue: "active",
    },
  ];

  const getActions = (): DataTableAction<Banner>[] => [
    {
      label: "Restore",
      icon: RotateCcw,
      onClick: (banner) => restoreBanner(banner._id),
      variant: "outline",
      visible: (banner) => !!banner.deletedAt,
    },
    {
      label: "Edit",
      icon: Edit,
      onClick: (banner) => { setEditingBanner(banner); setIsModalOpen(true); },
      variant: "ghost",
      visible: (banner) => !banner.deletedAt && !isExpired(banner),
    },
    {
      label: "Delete",
      icon: Trash2,
      onClick: (banner) => { setDeletingBanner(banner); setDeleteDialogOpen(true); },
      variant: "ghost",
      visible: (banner) => !banner.deletedAt,
    },
  ];

  const actions = getActions();

  const useBannersFetcher = (params: any) => {
    const apiParams: any = {
      page: params.page || 1,
      limit: params.limit || 10,
      ...(params.search && { search: params.search }),
      ...(params.sort && params.sort.key && { sort: params.sort.key, order: params.sort.order }),
      ...(params.isActive && params.isActive !== "all" && { isActive: params.isActive === "true" }),
      ...(params.deletedFilter === "all" && { deleted: "true" as const }),
      ...(params.deletedFilter === "deleted" && { deleted: "only" as const }),
    };

    latestParamsRef.current = { filters: apiParams };
    const result = useAdminBanners(apiParams);
    return { data: result.data, isLoading: result.isLoading, isFetching: result.isFetching, isError: result.isError, error: result.error };
  };

  useEffect(() => {
    if (latestParamsRef.current) setCurrentFilterState(latestParamsRef.current);
  });

  const bulkActions = useMemo(() => {
    const isDeletedOnly = latestParamsRef.current?.filters?.deleted === "only";

    if (isDeletedOnly) {
      return [
        {
          label: "Restore",
          icon: RotateCcw,
          onClick: async (banners: Banner[]) => {
            if (!window.confirm(`Are you sure you want to restore ${banners.length} banner(s)?`)) return;
            await bulkRestoreBanners(banners.map((b) => b._id));
          },
          variant: "outline" as const,
          minSelected: 1,
        },
        {
          label: "Permanent Delete",
          icon: AlertTriangle,
          onClick: (banners: Banner[]) => {
            setBulkPermDeleteBannersList(banners);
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
        onClick: (banners: Banner[]) => { setBulkDeleteBannersList(banners); setBulkDeleteDialogOpen(true); },
        variant: "destructive" as const,
        minSelected: 1,
      },
    ];
  }, [currentFilterState, bulkRestoreBanners, bulkPermanentDeleteBanners]);

  return (
    <>
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between mb-6">
        <div>
          <nav className="text-sm text-muted-foreground mb-2">
            <span>Home</span><span className="mx-2">/</span><span className="text-foreground">Banners</span>
          </nav>
          <h1 className="text-3xl font-semibold">Banner Management</h1>
          <p className="text-muted-foreground mt-1">Create and manage sale banners for the homepage carousel</p>
        </div>
        <Button
          className="gap-2 bg-primary hover:bg-primary-hover"
          onClick={() => { setEditingBanner(null); setIsModalOpen(true); }}
        >
          <Plus className="h-4 w-4" />
          Add Banner
        </Button>
      </div>

      <DataTable
        fetcher={useBannersFetcher}
        columns={columns}
        filters={filters}
        defaultSort={{ key: "order", order: "asc" }}
        defaultPageSize={10}
        pageSizeOptions={[5, 10, 20, 50]}
        rowActions={actions}
        selectable={true}
        getRowKey={(banner) => banner._id}
        urlSync={false}
        headerVariant="slate"
        bulkActions={bulkActions}
      />

      <BannerFormModal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingBanner(null); }}
        banner={editingBanner}
      />

      {deletingBanner && (
        <DeleteConfirmDialog
          isOpen={deleteDialogOpen}
          onClose={() => { setDeleteDialogOpen(false); setDeletingBanner(null); }}
          resourceName="banner"
          entityLabel={deletingBanner.heading}
          onConfirm={async () => { await deleteBanner(deletingBanner._id); }}
        />
      )}

      {bulkDeleteBannersList.length > 0 && (
        <DeleteConfirmDialog
          isOpen={bulkDeleteDialogOpen}
          onClose={() => { setBulkDeleteDialogOpen(false); setBulkDeleteBannersList([]); }}
          resourceName="banner"
          entityLabel={`${bulkDeleteBannersList.length} banner(s)`}
          entityCount={bulkDeleteBannersList.length}
          isBulk={true}
          onConfirm={async () => { await bulkDeleteBannersMutation(bulkDeleteBannersList.map((b) => b._id)); }}
        />
      )}

      {bulkPermDeleteDialogOpen && (
        <DeleteConfirmDialog
          isOpen={bulkPermDeleteDialogOpen}
          onClose={() => { setBulkPermDeleteDialogOpen(false); setBulkPermDeleteBannersList([]); }}
          resourceName="banner"
          entityLabel=""
          entityCount={bulkPermDeleteBannersList.length}
          isBulk={true}
          onConfirm={async () => {
            await bulkPermanentDeleteBanners(bulkPermDeleteBannersList.map((b) => b._id));
            setBulkPermDeleteDialogOpen(false);
            setBulkPermDeleteBannersList([]);
          }}
        />
      )}
    </>
  );
}
