import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ArrowLeft, ExternalLink, Loader2,
  User, MapPin, CreditCard, Truck, PackageCheck, AlertCircle,
} from "lucide-react";
import { useAdminOrderDetails, AdminOrderDetails } from "@/features/orders/hooks/useAdminOrderDetails";
import { formatCurrency } from "@/shared/utils/currency";
import { useUpdateOrderStatus, useUpdateOrderTracking, getOrderStatusErrorMessage } from "@/features/orders/hooks/useAdminOrderStatusMutation";
import { toast } from "@/shared/utils/toast";

// ── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, { variant: 'success' | 'default' | 'destructive' | 'warning' | 'secondary' | 'outline'; label: string }> = {
  PLACED:    { variant: 'secondary',   label: 'Placed'    },
  PAID:      { variant: 'success',     label: 'Paid'      },
  SHIPPED:   { variant: 'default',     label: 'Shipped'   },
  DELIVERED: { variant: 'success',     label: 'Delivered' },
  CANCELLED: { variant: 'destructive', label: 'Cancelled' },
  REFUNDED:  { variant: 'warning',     label: 'Refunded'  },
};

function getStatusVariant(s: string) {
  return STATUS_CONFIG[s]?.variant ?? 'default';
}

function getPaymentVariant(s?: string) {
  if (!s) return 'default' as const;
  const l = s.toLowerCase();
  if (l === 'paid' || l === 'success') return 'success' as const;
  if (l === 'failed') return 'destructive' as const;
  return 'warning' as const;
}

function capFirst(s?: string) {
  if (!s) return 'N/A';
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

function formatIST(dateString?: string) {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

function formatAddr(a?: AdminOrderDetails['shippingAddress']) {
  if (!a) return null;
  const parts = [a.line1, a.line2, [a.city, a.state].filter(Boolean).join(', '), a.pincode, a.country].filter(Boolean);
  return parts.length ? parts.join('\n') : null;
}

// ── Skeleton ─────────────────────────────────────────────────────────────────

function Skel() {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-6 w-24 ml-1" />
        <Skeleton className="h-6 w-20 ml-auto" />
      </div>
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 space-y-4">
          <Card>
            <CardHeader><Skeleton className="h-5 w-28" /></CardHeader>
            <CardContent className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="h-14 w-14 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <Skeleton className="h-4 w-16" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
        <div className="w-full xl:w-72 shrink-0 space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader><Skeleton className="h-4 w-24" /></CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-3/4" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Sidebar info row ──────────────────────────────────────────────────────────

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] text-muted-foreground uppercase tracking-wide mb-0.5">{label}</p>
      <div className="text-sm font-medium">{value}</div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function OrderDetails() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { data: order, isLoading, isError, error } = useAdminOrderDetails(orderId || '');

  const updateStatusMutation = useUpdateOrderStatus();
  const updateTrackingMutation = useUpdateOrderTracking();

  const [courier, setCourier] = useState('');
  const [trackingId, setTrackingId] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [trackingError, setTrackingError] = useState('');
  const [showDeliveryDialog, setShowDeliveryDialog] = useState(false);

  const handleMarkAsShipped = async () => {
    if (!orderId || !order) return;
    setTrackingError('');
    if (!courier.trim()) { setTrackingError('Courier name is required'); return; }
    if (!trackingId.trim()) { setTrackingError('Tracking ID is required'); return; }
    try {
      await updateStatusMutation.mutateAsync({ orderId, data: { status: 'SHIPPED' } });
      await updateTrackingMutation.mutateAsync({
        orderId,
        data: { courier: courier.trim(), trackingId: trackingId.trim(), trackingUrl: trackingUrl.trim() || undefined },
      });
      setCourier(''); setTrackingId(''); setTrackingUrl('');
      toast.success('Order marked as shipped successfully');
    } catch (err) {
      toast.error(getOrderStatusErrorMessage(err));
    }
  };

  const handleMarkAsDelivered = async () => {
    if (!orderId) return;
    try {
      await updateStatusMutation.mutateAsync({ orderId, data: { status: 'DELIVERED' } });
      setShowDeliveryDialog(false);
      toast.success('Order marked as delivered successfully');
    } catch (err) {
      toast.error(getOrderStatusErrorMessage(err));
      setShowDeliveryDialog(false);
    }
  };

  if (isLoading) return <Skel />;

  if (isError || !order) {
    return (
      <div className="space-y-5">
        <Button variant="ghost" size="sm" onClick={() => navigate('/orders')} className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Back to Orders
        </Button>
        <Card>
          <CardContent className="py-16 text-center">
            <AlertCircle className="h-10 w-10 text-destructive mx-auto mb-3" />
            <p className="font-semibold text-lg mb-1">Order not found</p>
            <p className="text-muted-foreground text-sm">
              {error instanceof Error ? error.message : 'The order you are looking for does not exist.'}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isPaid      = order.status === 'PAID';
  const isShipped   = order.status === 'SHIPPED';
  const showActions = isPaid || isShipped;
  const isProcessing = updateStatusMutation.isPending || updateTrackingMutation.isPending;
  const hasTracking  = order.tracking && (order.tracking.courier || order.tracking.trackingId);
  const custName     = order.userId?.name || order.guestEmail || 'Guest';
  const custEmail    = order.userId?.email || order.guestEmail || '—';
  const custPhone    = order.guestPhone || '—';
  const addr         = formatAddr(order.shippingAddress);

  return (
    <div className="space-y-5">

      {/* ── Header ─────────────────────────────────────────────────────────────── */}
      <div>
        <nav className="text-xs text-muted-foreground mb-3 flex items-center gap-1.5">
          <span className="hover:text-foreground cursor-pointer" onClick={() => navigate('/dashboard')}>Home</span>
          <span>/</span>
          <span className="hover:text-foreground cursor-pointer" onClick={() => navigate('/orders')}>Orders</span>
          <span>/</span>
          <span className="text-foreground">Order Details</span>
        </nav>

        <div className="flex items-center gap-3 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => navigate('/orders')} className="gap-1.5 h-8 shrink-0">
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl md:text-2xl font-bold leading-tight">
                {order.orderNumber || order._id}
              </h1>
              <Badge variant={getStatusVariant(order.status)} className="text-xs">
                {order.status}
              </Badge>
              <Badge variant={getPaymentVariant(order.payment?.status)} className="text-xs">
                {capFirst(order.payment?.status)}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{formatIST(order.createdAt)}</p>
          </div>

          <p className="text-2xl font-bold shrink-0">{formatCurrency(order.grandTotal)}</p>
        </div>
      </div>

      {/* ── Body: two columns ──────────────────────────────────────────────────── */}
      <div className="flex flex-col xl:flex-row gap-6 items-start">

        {/* ── LEFT: Items + Actions ─────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 space-y-4">

          {/* Order Items */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <PackageCheck className="h-4 w-4 text-primary" />
                Order Items <span className="text-muted-foreground font-normal text-sm">({order.items?.length ?? 0})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {order.items?.length ? (
                <>
                  {/* Items */}
                  <div className="divide-y divide-border">
                    {order.items.map((item, idx) => (
                      <div key={item._id || idx} className="flex items-center gap-3 px-6 py-4 hover:bg-muted/30 transition-colors">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-14 h-14 rounded-lg object-cover border border-border flex-shrink-0"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-lg bg-muted border border-border flex-shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <Link
                            to={`/products/view/${item.productCode || item.productId}`}
                            className="font-medium text-sm hover:text-primary transition-colors inline-flex items-center gap-1.5 group"
                          >
                            <span className="truncate max-w-[260px]">{item.title}</span>
                            <ExternalLink className="h-3 w-3 text-muted-foreground group-hover:text-primary flex-shrink-0" />
                          </Link>
                          {item.variantSku && (
                            <p className="text-xs text-muted-foreground font-mono mt-0.5">SKU: {item.variantSku}</p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-semibold">{formatCurrency(item.totalPrice)}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {item.qty} × {formatCurrency(item.unitPrice)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Totals */}
                  <div className="border-t border-border bg-muted/20 px-6 py-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span>{formatCurrency(order.subTotal)}</span>
                    </div>
                    {order.shippingFee > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Shipping</span>
                        <span>{formatCurrency(order.shippingFee)}</span>
                      </div>
                    )}
                    {order.discount > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Discount</span>
                        <span className="text-emerald-600">−{formatCurrency(order.discount)}</span>
                      </div>
                    )}
                    {order.tax > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Tax</span>
                        <span>{formatCurrency(order.tax)}</span>
                      </div>
                    )}
                    <div className="h-px bg-border" />
                    <div className="flex justify-between font-bold text-base pt-0.5">
                      <span>Total</span>
                      <span>{formatCurrency(order.grandTotal)}</span>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-muted-foreground p-6 text-sm">No items found in this order.</p>
              )}
            </CardContent>
          </Card>

          {/* Order Actions */}
          {showActions && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Truck className="h-4 w-4 text-primary" />
                  {isPaid ? 'Mark as Shipped' : 'Mark as Delivered'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isPaid && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="courier" className="text-xs">Courier Name <span className="text-destructive">*</span></Label>
                        <Input
                          id="courier"
                          value={courier}
                          onChange={(e) => { setCourier(e.target.value); setTrackingError(''); }}
                          placeholder="FedEx, DHL, India Post…"
                          disabled={isProcessing}
                          className={`mt-1.5 ${trackingError && !courier.trim() ? 'border-destructive' : ''}`}
                        />
                      </div>
                      <div>
                        <Label htmlFor="trackingId" className="text-xs">Tracking ID <span className="text-destructive">*</span></Label>
                        <Input
                          id="trackingId"
                          value={trackingId}
                          onChange={(e) => { setTrackingId(e.target.value); setTrackingError(''); }}
                          placeholder="Enter tracking number"
                          disabled={isProcessing}
                          className={`mt-1.5 ${trackingError && !trackingId.trim() ? 'border-destructive' : ''}`}
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="trackingUrl" className="text-xs">Tracking URL <span className="text-muted-foreground font-normal">(optional)</span></Label>
                      <Input
                        id="trackingUrl"
                        type="url"
                        value={trackingUrl}
                        onChange={(e) => setTrackingUrl(e.target.value)}
                        placeholder="https://tracking.example.com/…"
                        disabled={isProcessing}
                        className="mt-1.5"
                      />
                    </div>
                    {trackingError && <p className="text-xs text-destructive">{trackingError}</p>}
                    <Button onClick={handleMarkAsShipped} disabled={isProcessing} size="sm" className="gap-2">
                      {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <Truck className="h-3.5 w-3.5" />
                      Mark as Shipped
                    </Button>
                  </div>
                )}
                {isShipped && (
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">Confirm that this order has been delivered to the customer.</p>
                    <Button onClick={() => setShowDeliveryDialog(true)} disabled={isProcessing} size="sm" className="gap-2">
                      {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <PackageCheck className="h-3.5 w-3.5" />
                      Mark as Delivered
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Refund Info */}
          {(order.refundStatus || order.status === 'REFUNDED' || order.status === 'CANCELLED') && (
            <Card className="border-destructive/30">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-4 w-4" />
                  Refund / Cancellation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {order.refundStatus && (
                  <InfoRow label="Refund Status" value={
                    <Badge variant={
                      order.refundStatus === 'COMPLETED' ? 'success' :
                      order.refundStatus === 'FAILED' ? 'destructive' :
                      order.refundStatus === 'PENDING' ? 'warning' : 'default'
                    }>{order.refundStatus}</Badge>
                  } />
                )}
                {order.payment?.amount && (
                  <InfoRow label="Refund Amount" value={formatCurrency(order.payment.amount)} />
                )}
                {order.cancelledAt && (
                  <InfoRow label="Cancelled At" value={formatIST(order.cancelledAt)} />
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* ── RIGHT: Metadata sidebar ───────────────────────────────────────────── */}
        <div className="w-full xl:w-72 shrink-0 space-y-4">

          {/* Customer */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-primary" /> Customer
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <InfoRow label="Name" value={custName} />
              <InfoRow label="Email" value={<span className="break-all">{custEmail}</span>} />
              {custPhone !== '—' && <InfoRow label="Phone" value={custPhone} />}
              {order.userId?._id && (
                <Link
                  to={`/customers/${order.userId._id}`}
                  className="text-xs text-primary hover:underline flex items-center gap-1 mt-1"
                >
                  View customer profile <ExternalLink className="h-3 w-3" />
                </Link>
              )}
            </CardContent>
          </Card>

          {/* Shipping Address */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-primary" /> Shipping Address
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-0.5">
              {order.shippingAddress?.name && (
                <p className="font-medium">{order.shippingAddress.name}</p>
              )}
              {addr ? (
                <p className="text-muted-foreground leading-relaxed whitespace-pre-line text-xs mt-1">{addr}</p>
              ) : (
                <p className="text-muted-foreground text-xs">No address provided</p>
              )}
              {order.shippingAddress?.phone && (
                <p className="text-muted-foreground text-xs mt-1">📞 {order.shippingAddress.phone}</p>
              )}
            </CardContent>
          </Card>

          {/* Payment */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <CreditCard className="h-3.5 w-3.5 text-primary" /> Payment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <InfoRow label="Method" value={capFirst(order.payment?.method)} />
              <InfoRow label="Status" value={
                <Badge variant={getPaymentVariant(order.payment?.status)} className="text-xs">
                  {capFirst(order.payment?.status)}
                </Badge>
              } />
              {order.paidAt && <InfoRow label="Paid At" value={<span className="text-xs">{formatIST(order.paidAt)}</span>} />}
              {order.razorpayOrderId && (
                <InfoRow label="Razorpay Order" value={
                  <span className="font-mono text-xs break-all text-muted-foreground">{order.razorpayOrderId}</span>
                } />
              )}
              {order.razorpayPaymentId && (
                <InfoRow label="Razorpay Payment" value={
                  <span className="font-mono text-xs break-all text-muted-foreground">{order.razorpayPaymentId}</span>
                } />
              )}
            </CardContent>
          </Card>

          {/* Tracking */}
          {hasTracking && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Truck className="h-3.5 w-3.5 text-primary" /> Tracking
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {order.tracking?.courier && (
                  <InfoRow label="Courier" value={order.tracking.courier} />
                )}
                {order.tracking?.trackingId && (
                  <InfoRow label="Tracking ID" value={
                    <span className="font-mono text-xs">{order.tracking.trackingId}</span>
                  } />
                )}
                {order.tracking?.trackingUrl && (
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wide mb-0.5">Tracking URL</p>
                    <a
                      href={order.tracking.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary text-xs hover:underline flex items-center gap-1 break-all"
                    >
                      Track shipment <ExternalLink className="h-3 w-3 flex-shrink-0" />
                    </a>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Timeline */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Order Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-3 text-xs">
                <li className="flex gap-2.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium">Order Placed</p>
                    <p className="text-muted-foreground">{formatIST(order.createdAt)}</p>
                  </div>
                </li>
                {order.paidAt && (
                  <li className="flex gap-2.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">Payment Received</p>
                      <p className="text-muted-foreground">{formatIST(order.paidAt)}</p>
                    </div>
                  </li>
                )}
                {order.shippedAt && (
                  <li className="flex gap-2.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">Shipped</p>
                      <p className="text-muted-foreground">{formatIST(order.shippedAt)}</p>
                    </div>
                  </li>
                )}
                {order.deliveredAt && (
                  <li className="flex gap-2.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-emerald-600">Delivered</p>
                      <p className="text-muted-foreground">{formatIST(order.deliveredAt)}</p>
                    </div>
                  </li>
                )}
                {order.cancelledAt && (
                  <li className="flex gap-2.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-destructive mt-1.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-destructive">Cancelled</p>
                      <p className="text-muted-foreground">{formatIST(order.cancelledAt)}</p>
                    </div>
                  </li>
                )}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Delivery Confirmation Dialog ──────────────────────────────────────── */}
      <AlertDialog open={showDeliveryDialog} onOpenChange={(open) => !open && !isProcessing && setShowDeliveryDialog(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark Order as Delivered</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to mark this order as delivered? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleMarkAsDelivered} disabled={isProcessing}>
              {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm Delivered
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
