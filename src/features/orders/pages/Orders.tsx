import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, Trash2, RotateCcw, AlertTriangle } from "lucide-react";
import { useState, useMemo, useRef, useEffect } from "react";
import { DataTableColumn, DataTableFilter, DataTableAction } from "@/shared/components/DataTable/types";
import { DataTable } from "@/shared/components/DataTable/DataTable";
import {
  useAdminOrders,
  useBulkRestoreOrders,
  useBulkPermanentDeleteOrders,
  AdminOrder,
} from "@/features/orders/hooks/useAdminOrders";
import { formatCurrency } from "@/shared/utils/currency";
import { DeleteConfirmDialog } from "@/shared/components/DeleteConfirmDialog";
import { useDeleteResource } from "@/shared/hooks/useDeleteResource";

export default function Orders() {
  const navigate = useNavigate();
  const [currentFilterState, setCurrentFilterState] = useState<any>({});
  const latestParamsRef = useRef<any>({});
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingOrder, setDeletingOrder] = useState<AdminOrder | null>(null);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [bulkDeleteOrdersList, setBulkDeleteOrdersList] = useState<AdminOrder[]>([]);
  const [bulkPermDeleteDialogOpen, setBulkPermDeleteDialogOpen] = useState(false);
  const [bulkPermDeleteOrdersList, setBulkPermDeleteOrdersList] = useState<AdminOrder[]>([]);

  const { singleDelete: deleteOrder, bulkDelete: bulkDeleteOrdersMutation } = useDeleteResource({
    resource: "orders",
    invalidateKeys: [["admin", "orders"]],
    idField: "orderIds",
  });
  const { mutateAsync: bulkRestoreOrders } = useBulkRestoreOrders();
  const { mutateAsync: bulkPermanentDeleteOrders } = useBulkPermanentDeleteOrders();

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getCustomerName = (order: AdminOrder) => {
    if (order.userId?.name) return order.userId.name;
    if (order.guestEmail) return order.guestEmail;
    return "Guest";
  };

  const getStatusBadgeVariant = (status: AdminOrder["status"]) => {
    switch (status) {
      case "PAID": return "success";
      case "SHIPPED": return "default";
      case "DELIVERED": return "success";
      case "CANCELLED": return "destructive";
      case "REFUNDED": return "warning";
      default: return "default";
    }
  };

  const getPaymentStatusBadgeVariant = (paymentStatus?: string) => {
    if (!paymentStatus) return "default";
    const status = paymentStatus.toLowerCase();
    if (status === "paid" || status === "success") return "success";
    if (status === "failed") return "destructive";
    return "warning";
  };

  const formatPaymentStatus = (paymentStatus?: string) => {
    if (!paymentStatus) return "N/A";
    return paymentStatus.charAt(0).toUpperCase() + paymentStatus.slice(1).toLowerCase();
  };

  const columns: DataTableColumn<AdminOrder>[] = [
    {
      key: "orderNumber",
      header: "ORDER ID",
      align: "center",
      cell: (order) => <span className="font-medium">{order.orderNumber || order._id.slice(-8)}</span>,
    },
    {
      key: "customer",
      header: "CUSTOMER",
      align: "center",
      sortable: true,
      cell: (order) => <span className="text-sm">{getCustomerName(order)}</span>,
    },
    {
      key: "total",
      header: "TOTAL AMOUNT",
      align: "center",
      sortable: true,
      cell: (order) => <span className="font-medium">{formatCurrency(order.grandTotal)}</span>,
    },
    {
      key: "paymentStatus",
      header: "PAYMENT STATUS",
      align: "center",
      cell: (order) => (
        <Badge variant={getPaymentStatusBadgeVariant(order.payment?.status)}>
          {formatPaymentStatus(order.payment?.status)}
        </Badge>
      ),
    },
    {
      key: "orderStatus",
      header: "ORDER STATUS",
      align: "center",
      cell: (order) => <Badge variant={getStatusBadgeVariant(order.status)}>{order.status}</Badge>,
    },
    {
      key: "createdAt",
      header: "CREATED DATE",
      align: "center",
      sortable: true,
      cell: (order) => <span className="text-sm text-muted-foreground">{formatDate(order.createdAt)}</span>,
    },
  ];

  const filters: DataTableFilter[] = [
    {
      key: "status",
      label: "Order Status",
      type: "select",
      options: [
        { label: "All", value: "all" },
        { label: "Paid", value: "PAID" },
        { label: "Shipped", value: "SHIPPED" },
        { label: "Delivered", value: "DELIVERED" },
        { label: "Cancelled", value: "CANCELLED" },
        { label: "Refunded", value: "REFUNDED" },
      ],
      defaultValue: "all",
    },
    {
      key: "paymentStatus",
      label: "Payment Status",
      type: "select",
      options: [
        { label: "All", value: "all" },
        { label: "Paid", value: "paid" },
        { label: "Pending", value: "pending" },
        { label: "Failed", value: "failed" },
      ],
      defaultValue: "all",
    },
    {
      key: "paymentMethod",
      label: "Payment Method",
      type: "select",
      options: [
        { label: "All", value: "all" },
        { label: "Card", value: "card" },
        { label: "UPI", value: "upi" },
        { label: "Net Banking", value: "netbanking" },
        { label: "COD", value: "cod" },
      ],
      defaultValue: "all",
    },
  ];

  const actions: DataTableAction<AdminOrder>[] = [
    {
      label: "View",
      icon: Eye,
      onClick: (order) => navigate(`/orders/${order._id}`),
      variant: "outline",
    },
    {
      label: "Delete",
      icon: Trash2,
      onClick: (order) => {
        setDeletingOrder(order);
        setDeleteDialogOpen(true);
      },
      variant: "ghost",
    },
  ];

  const useOrdersFetcher = (params: any) => {
    const apiParams: any = {
      page: params.page || 1,
      limit: params.limit || 10,
      ...(params.search && { search: params.search }),
      ...(params.sort && params.sort.key && { sort: params.sort.key, order: params.sort.order }),
      ...(params.status && params.status !== "all" && { status: params.status as AdminOrder["status"] }),
      ...(params.paymentStatus && params.paymentStatus !== "all" && { paymentStatus: params.paymentStatus }),
      ...(params.paymentMethod && params.paymentMethod !== "all" && { paymentMethod: params.paymentMethod }),
      ...(params.deletedFilter === "all" && { deleted: "true" as const }),
      ...(params.deletedFilter === "deleted" && { deleted: "only" as const }),
    };

    latestParamsRef.current = { filters: apiParams };
    const result = useAdminOrders(apiParams);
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
          onClick: async (orders: AdminOrder[]) => {
            if (!window.confirm(`Are you sure you want to restore ${orders.length} order(s)?`)) return;
            await bulkRestoreOrders(orders.map((o) => o._id));
          },
          variant: "outline" as const,
          minSelected: 1,
        },
        {
          label: "Permanent Delete",
          icon: AlertTriangle,
          onClick: (orders: AdminOrder[]) => {
            setBulkPermDeleteOrdersList(orders);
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
        onClick: (orders: AdminOrder[]) => {
          setBulkDeleteOrdersList(orders);
          setBulkDeleteDialogOpen(true);
        },
        variant: "destructive" as const,
        minSelected: 1,
      },
    ];
  }, [currentFilterState, bulkRestoreOrders, bulkPermanentDeleteOrders]);

  return (
    <>
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between mb-6">
        <div>
          <nav className="text-sm text-muted-foreground mb-2">
            <span>Home</span><span className="mx-2">/</span><span className="text-foreground">Orders</span>
          </nav>
          <h1 className="text-3xl font-semibold">Orders</h1>
          <p className="text-muted-foreground mt-1">Manage customer orders</p>
        </div>
      </div>

      <DataTable
        fetcher={useOrdersFetcher}
        columns={columns}
        filters={filters}
        defaultSort={{ key: "createdAt", order: "desc" }}
        defaultPageSize={10}
        pageSizeOptions={[5, 10, 20, 50]}
        rowActions={actions}
        selectable={true}
        getRowKey={(order) => order._id}
        urlSync={false}
        headerVariant="slate"
        bulkActions={bulkActions}
      />

      {deletingOrder && (
        <DeleteConfirmDialog
          isOpen={deleteDialogOpen}
          onClose={() => { setDeleteDialogOpen(false); setDeletingOrder(null); }}
          resourceName="order"
          entityLabel={deletingOrder.orderNumber || deletingOrder._id.slice(-8)}
          onConfirm={async () => { await deleteOrder(deletingOrder._id); }}
        />
      )}

      {bulkDeleteOrdersList.length > 0 && (
        <DeleteConfirmDialog
          isOpen={bulkDeleteDialogOpen}
          onClose={() => { setBulkDeleteDialogOpen(false); setBulkDeleteOrdersList([]); }}
          resourceName="order"
          entityLabel={`${bulkDeleteOrdersList.length} order(s)`}
          entityCount={bulkDeleteOrdersList.length}
          isBulk={true}
          onConfirm={async () => { await bulkDeleteOrdersMutation(bulkDeleteOrdersList.map((o) => o._id)); }}
        />
      )}

      {bulkPermDeleteDialogOpen && (
        <DeleteConfirmDialog
          isOpen={bulkPermDeleteDialogOpen}
          onClose={() => { setBulkPermDeleteDialogOpen(false); setBulkPermDeleteOrdersList([]); }}
          resourceName="order"
          entityLabel=""
          entityCount={bulkPermDeleteOrdersList.length}
          isBulk={true}
          onConfirm={async () => {
            await bulkPermanentDeleteOrders(bulkPermDeleteOrdersList.map((o) => o._id));
            setBulkPermDeleteDialogOpen(false);
            setBulkPermDeleteOrdersList([]);
          }}
        />
      )}
    </>
  );
}
