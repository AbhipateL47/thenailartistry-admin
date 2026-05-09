import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminCustomerFull } from '../hooks/useAdminCustomerFull';
import { formatDateIST } from '@/shared/utils/dateFormat';
import { formatCurrency } from '@/shared/utils/currency';
import { CustomerOrder, WishlistProduct } from '../services/customer.service';

// ── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function getOrderStatusVariant(
  status: string,
): 'success' | 'default' | 'destructive' | 'warning' | 'secondary' | 'outline' {
  switch (status.toUpperCase()) {
    case 'PAID':
      return 'success';
    case 'SHIPPED':
      return 'default';
    case 'DELIVERED':
      return 'success';
    case 'CANCELLED':
      return 'destructive';
    case 'REFUNDED':
      return 'warning';
    case 'PLACED':
      return 'secondary';
    default:
      return 'default';
  }
}

// ── Skeleton ─────────────────────────────────────────────────────────────────

function CustomerDetailsSkeleton() {
  return (
    <div className="space-y-6">
      {/* Breadcrumb + header */}
      <div>
        <Skeleton className="h-4 w-56 mb-4" />
        <div className="flex items-center gap-4">
          <Skeleton className="h-9 w-20" />
          <div>
            <Skeleton className="h-7 w-40 mb-1" />
            <Skeleton className="h-4 w-52" />
          </div>
        </div>
      </div>

      {/* Two column layout */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left column */}
        <div className="lg:w-72 shrink-0 space-y-4">
          <Card>
            <CardContent className="pt-6 flex flex-col items-center gap-3">
              <Skeleton className="h-16 w-16 rounded-full" />
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-4 w-28" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-28" />
            </CardHeader>
            <CardContent className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i}>
                  <Skeleton className="h-3 w-24 mb-1" />
                  <Skeleton className="h-4 w-40" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="flex-1 space-y-4">
          <Card>
            <CardHeader>
              <Skeleton className="h-5 w-20" />
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ── Orders table ─────────────────────────────────────────────────────────────

function OrdersTable({ orders }: { orders: CustomerOrder[] }) {
  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
        <ShoppingBag className="h-8 w-8 opacity-40" />
        <p className="text-sm">No orders yet</p>
      </div>
    );
  }

  return (
    <div className="max-h-72 overflow-y-auto overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="sticky top-0 z-10 bg-card">
          <tr className="border-b border-border">
            <th className="text-left py-2 px-3 font-medium text-muted-foreground">Order #</th>
            <th className="text-left py-2 px-3 font-medium text-muted-foreground">Status</th>
            <th className="text-center py-2 px-3 font-medium text-muted-foreground">Items</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">Total</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">Date</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr
              key={order._id}
              className="border-b border-border last:border-0 hover:bg-muted/40 transition-colors"
            >
              <td className="py-2.5 px-3">
                <Link
                  to={`/orders/${order._id}`}
                  className="font-medium text-primary hover:underline"
                >
                  {order.orderNumber}
                </Link>
              </td>
              <td className="py-2.5 px-3">
                <Badge variant={getOrderStatusVariant(order.status)} className="text-xs">
                  {order.status}
                </Badge>
              </td>
              <td className="py-2.5 px-3 text-center text-muted-foreground">
                {order.items.length}
              </td>
              <td className="py-2.5 px-3 text-right font-medium">
                {formatCurrency(order.grandTotal)}
              </td>
              <td className="py-2.5 px-3 text-right text-muted-foreground whitespace-nowrap">
                {formatDateIST(order.createdAt, {
                  hour: undefined,
                  minute: undefined,
                  hour12: undefined,
                })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Wishlist grid ─────────────────────────────────────────────────────────────

function WishlistGrid({ wishlist }: { wishlist: WishlistProduct[] }) {
  if (wishlist.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
        <Heart className="h-8 w-8 opacity-40" />
        <p className="text-sm">No wishlist items</p>
      </div>
    );
  }

  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {wishlist.map((p) => {
        const firstVariant = p.variants?.[0];
        const displayName = p.title || p.name;
        return (
          <Link
            key={p._id}
            to={`/products/view/${p.productCode}`}
            className="group w-36 shrink-0 rounded-lg border border-border bg-card hover:border-primary/40 transition-colors overflow-hidden"
          >
            <div className="aspect-square bg-muted overflow-hidden">
              {p.primaryImage ? (
                <img
                  src={p.primaryImage}
                  alt={displayName}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  <Heart className="h-8 w-8 opacity-30" />
                </div>
              )}
            </div>
            <div className="p-2.5 space-y-0.5">
              <p className="text-xs font-medium line-clamp-2 leading-tight">{displayName}</p>
              <p className="text-xs text-muted-foreground">{p.productCode}</p>
              {firstVariant && (
                <p className="text-xs font-semibold text-primary">
                  {formatCurrency(firstVariant.price)}
                </p>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function CustomerDetails() {
  const { customerId } = useParams<{ customerId: string }>();
  const navigate = useNavigate();
  const { data: customer, isLoading, isError, error } = useAdminCustomerFull(customerId ?? '');

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto">
        <CustomerDetailsSkeleton />
      </div>
    );
  }

  if (isError || !customer) {
    return (
      <div className="max-w-6xl mx-auto">
        <Card className="border-destructive/30">
          <CardContent className="pt-6 flex flex-col items-center gap-4 py-10">
            <p className="text-destructive font-medium">
              {error instanceof Error ? error.message : 'Failed to load customer details'}
            </p>
            <Button variant="outline" onClick={() => navigate('/customers')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Customers
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isDeleted = !!customer.deletedAt;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <nav className="text-sm text-muted-foreground">
        <span>Home</span>
        <span className="mx-2">/</span>
        <Link to="/customers" className="hover:text-foreground transition-colors">
          Customers
        </Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">Customer Details</span>
      </nav>

      {/* Page header */}
      <div className="flex items-start gap-4">
        <Button variant="outline" size="sm" onClick={() => navigate('/customers')}>
          <ArrowLeft className="h-4 w-4 mr-1.5" />
          Back
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-semibold truncate">{customer.name || 'Unknown'}</h1>
            <Badge variant={isDeleted ? 'destructive' : 'success'}>
              {isDeleted ? 'Deleted' : 'Active'}
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm mt-0.5">{customer.email}</p>
        </div>
      </div>

      {/* Two-column layout */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* ── Left column ── */}
        <div className="lg:w-72 shrink-0 space-y-4">
          {/* Profile card */}
          <Card>
            <CardContent className="pt-6 flex flex-col items-center gap-3 pb-6">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xl font-bold">
                {customer.name ? getInitials(customer.name) : '?'}
              </div>
              <div className="text-center">
                <p className="font-semibold">{customer.name || 'N/A'}</p>
                <p className="text-sm text-muted-foreground break-all">{customer.email}</p>
                {customer.phone && (
                  <p className="text-sm text-muted-foreground mt-0.5">{customer.phone}</p>
                )}
              </div>
              <Badge
                variant={customer.role === 'admin' ? 'destructive' : customer.role === 'manager' ? 'warning' : 'secondary'}
                className="capitalize"
              >
                {customer.role}
              </Badge>
            </CardContent>
          </Card>

          {/* Account Info card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                Account Info
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-0">
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Joined</p>
                <p className="text-sm font-medium">
                  {formatDateIST(customer.createdAt, {
                    hour: undefined,
                    minute: undefined,
                    hour12: undefined,
                  })}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Email Verified</p>
                <Badge variant={customer.isEmailVerified ? 'success' : 'secondary'} className="text-xs">
                  {customer.isEmailVerified ? 'Yes' : 'No'}
                </Badge>
              </div>
              {customer.addresses && customer.addresses.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1.5">Addresses</p>
                  <div className="space-y-2">
                    {customer.addresses.slice(0, 2).map((addr, idx) => (
                      <div
                        key={idx}
                        className="text-xs border border-border/60 rounded-md p-2 bg-muted/30"
                      >
                        {addr.label && (
                          <p className="font-medium capitalize mb-0.5">{addr.label}</p>
                        )}
                        {addr.line1 && <p className="text-muted-foreground">{addr.line1}</p>}
                        {addr.line2 && <p className="text-muted-foreground">{addr.line2}</p>}
                        {(addr.city || addr.state) && (
                          <p className="text-muted-foreground">
                            {[addr.city, addr.state].filter(Boolean).join(', ')}
                          </p>
                        )}
                        {addr.postalCode && (
                          <p className="text-muted-foreground">{addr.postalCode}</p>
                        )}
                        {addr.isDefault && (
                          <Badge variant="outline" className="mt-1 text-xs border-primary/20 text-primary">
                            Default
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Right column ── */}
        <div className="flex-1 min-w-0 space-y-4">
          {/* Orders */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">Orders</CardTitle>
                <Badge variant="secondary" className="ml-auto">
                  {customer.orders.length}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <OrdersTable orders={customer.orders} />
            </CardContent>
          </Card>

          {/* Wishlist */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">Wishlist</CardTitle>
                <Badge variant="secondary" className="ml-auto">
                  {customer.wishlist.length}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <WishlistGrid wishlist={customer.wishlist} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
