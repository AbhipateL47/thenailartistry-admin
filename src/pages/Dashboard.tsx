import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, ShoppingCart, Users, IndianRupee, Minus, ExternalLink, Package, ChevronLeft, ChevronRight } from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Cell,
} from "recharts";
import { useAnalyticsOverview } from "@/features/analytics/hooks/useAnalytics";
import { formatCurrency } from "@/shared/utils/currency";

const PRIMARY_SHADES = ["#26b3b3", "#1f9999", "#33c7c7", "#5fd3d3", "#8de0e0", "#b3ecec"];
const getShade = (i: number) => PRIMARY_SHADES[i % PRIMARY_SHADES.length];

type TrendView = "day" | "month" | "year";

function getTrendParams(view: TrendView, offset: number): { startDate: string; endDate: string } {
  const now = new Date();
  if (view === "day") {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    const iso = d.toISOString().split("T")[0];
    return { startDate: iso, endDate: iso };
  }
  if (view === "month") {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const y = d.getFullYear(), m = d.getMonth();
    const start = `${y}-${String(m + 1).padStart(2, "0")}-01`;
    const end = new Date(y, m + 1, 0).toISOString().split("T")[0];
    return { startDate: start, endDate: end };
  }
  const year = now.getFullYear() + offset;
  return { startDate: `${year}-01-01`, endDate: `${year}-12-31` };
}

function getTrendLabel(view: TrendView, offset: number): string {
  const now = new Date();
  if (view === "day") {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    if (offset === 0) return "Today";
    if (offset === -1) return "Yesterday";
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }
  if (view === "month") {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  }
  return String(now.getFullYear() + offset);
}

function GrowthBadge({ growth }: { growth: number }) {
  if (growth === 0) return <span className="text-xs text-muted-foreground flex items-center gap-1"><Minus className="h-3 w-3" /> 0%</span>;
  if (growth > 0) return <span className="text-xs text-emerald-600 flex items-center gap-1"><TrendingUp className="h-3 w-3" /> +{growth.toFixed(1)}%</span>;
  return <span className="text-xs text-red-500 flex items-center gap-1"><TrendingDown className="h-3 w-3" /> {growth.toFixed(1)}%</span>;
}

function formatDateLabel(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [trendView, setTrendView] = useState<TrendView>("month");
  const [trendOffset, setTrendOffset] = useState(0);

  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const analyticsParams = (customStart && customEnd)
    ? { startDate: customStart, endDate: customEnd }
    : getTrendParams(trendView, trendOffset);

  const { data, isLoading } = useAnalyticsOverview(analyticsParams);

  const kpis = data?.kpis;
  const revenueTrend = data?.revenueTrend ?? [];
  const orderStatus = data?.orderStatus ?? {};
  const paymentMethods = data?.paymentMethods ?? [];
  const recentOrders = data?.recentOrders ?? [];
  const topProducts = data?.topProducts ?? [];
  const statusChartData = Object.entries(orderStatus).map(([status, count]) => ({ status, count }));

  const handleViewChange = (view: TrendView) => {
    setTrendView(view);
    setTrendOffset(0);
    setCustomStart("");
    setCustomEnd("");
  };

  const handleCustomDate = (field: "start" | "end", val: string) => {
    if (field === "start") setCustomStart(val);
    else setCustomEnd(val);
  };

  function todayStr() { return new Date().toISOString().split("T")[0]; }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Dashboard</h1>
          <p className="text-muted-foreground mt-0.5">Welcome to The Nail Artistry Admin Panel</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-md border border-border overflow-hidden text-xs font-medium">
            {(["day", "month", "year"] as TrendView[]).map((v) => (
              <button
                key={v}
                onClick={() => handleViewChange(v)}
                className={`px-3 py-1.5 capitalize transition-colors ${
                  trendView === v ? "bg-primary text-white" : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setTrendOffset((o) => o - 1)}
              className="p-1 rounded-md border border-border hover:bg-muted transition-colors"
            >
              <ChevronLeft className="h-4 w-4 text-muted-foreground" />
            </button>
            <span className="min-w-[120px] text-center text-sm font-medium">
              {customStart && customEnd ? `${customStart} – ${customEnd}` : getTrendLabel(trendView, trendOffset)}
            </span>
            <button
              onClick={() => setTrendOffset((o) => Math.min(0, o + 1))}
              disabled={trendOffset >= 0}
              className="p-1 rounded-md border border-border hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={customStart}
              max={customEnd || todayStr()}
              onChange={(e) => handleCustomDate("start", e.target.value)}
              className="text-xs border border-border rounded-md px-2 py-1.5 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <span className="text-muted-foreground text-xs">–</span>
            <input
              type="date"
              value={customEnd}
              min={customStart || undefined}
              max={todayStr()}
              onChange={(e) => handleCustomDate("end", e.target.value)}
              className="text-xs border border-border rounded-md px-2 py-1.5 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {(customStart || customEnd) && (
              <button
                onClick={() => { setCustomStart(""); setCustomEnd(""); }}
                className="text-xs text-muted-foreground hover:text-foreground px-1.5"
              >
                ✕
              </button>
            )}
          </div>
          <button
            onClick={() => navigate("/analytics")}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-muted text-muted-foreground transition-colors"
          >
            <ExternalLink className="h-3 w-3" />
            Full Analytics
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? <div className="h-8 w-24 bg-muted animate-pulse rounded" /> : formatCurrency(kpis?.revenue.current)}
            </div>
            <div className="mt-1">
              {isLoading ? <div className="h-4 w-16 bg-muted animate-pulse rounded" /> : <GrowthBadge growth={kpis?.revenue.growth ?? 0} />}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Discounts: {formatCurrency(kpis?.discountTotal)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? <div className="h-8 w-16 bg-muted animate-pulse rounded" /> : kpis?.orders.current ?? 0}
            </div>
            <div className="mt-1">
              {isLoading ? <div className="h-4 w-16 bg-muted animate-pulse rounded" /> : <GrowthBadge growth={kpis?.orders.growth ?? 0} />}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Total all-time: {kpis?.orders.total ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Customers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? <div className="h-8 w-16 bg-muted animate-pulse rounded" /> : kpis?.customers.current ?? 0}
            </div>
            <div className="mt-1">
              {isLoading ? <div className="h-4 w-16 bg-muted animate-pulse rounded" /> : <GrowthBadge growth={kpis?.customers.growth ?? 0} />}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Total all-time: {kpis?.customers.total ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Order Value</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? <div className="h-8 w-24 bg-muted animate-pulse rounded" /> : formatCurrency(kpis?.aov.current)}
            </div>
            <div className="mt-1">
              {isLoading ? <div className="h-4 w-16 bg-muted animate-pulse rounded" /> : <GrowthBadge growth={kpis?.aov.growth ?? 0} />}
            </div>
            <p className="text-xs text-muted-foreground mt-1">vs previous period</p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue Trend Chart */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Revenue Trend</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-64 bg-muted animate-pulse rounded" />
          ) : revenueTrend.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-muted-foreground">No revenue data for this period</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={revenueTrend} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#26b3b3" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#26b3b3" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tickFormatter={formatDateLabel} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} width={55} />
                <Tooltip formatter={(value: number) => [formatCurrency(value), "Revenue"]} labelFormatter={formatDateLabel} contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid hsl(var(--border))" }} />
                <Area type="monotone" dataKey="revenue" stroke="#26b3b3" strokeWidth={2} fill="url(#revenueGradient)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Order Status + Payment Methods */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Order Status</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-48 bg-muted animate-pulse rounded" />
            ) : statusChartData.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-muted-foreground">No order data</div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={statusChartData} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="status" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} width={70} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid hsl(var(--border))" }} />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {statusChartData.map((_, i) => <Cell key={i} fill={getShade(i)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Payment Methods</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-48 bg-muted animate-pulse rounded" />
            ) : paymentMethods.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-muted-foreground">No payment data</div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={paymentMethods} margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="method" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} width={30} />
                  <Tooltip formatter={(value: number, name: string) => [name === "revenue" ? formatCurrency(value) : value, name === "revenue" ? "Revenue" : "Orders"]} contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid hsl(var(--border))" }} />
                  <Bar dataKey="count" name="count" radius={[4, 4, 0, 0]}>
                    {paymentMethods.map((_, i) => <Cell key={i} fill={getShade(i)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders + Top Products */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Orders</CardTitle>
            <button onClick={() => navigate("/orders")} className="text-xs text-primary hover:underline flex items-center gap-1">View All <ExternalLink className="h-3 w-3" /></button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-10 bg-muted animate-pulse rounded" />)}</div>
            ) : recentOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent orders</p>
            ) : (
              <div className="space-y-3">
                {recentOrders.map((order) => (
                  <div key={order._id} className="flex items-center justify-between py-2 border-b border-border last:border-0 cursor-pointer hover:bg-muted/50 -mx-1 px-1 rounded" onClick={() => navigate(`/orders/${order._id}`)}>
                    <div>
                      <p className="text-sm font-medium">{order.orderNumber || order._id.slice(-8)}</p>
                      <p className="text-xs text-muted-foreground">{order.customer}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{formatCurrency(order.total)}</p>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{order.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Top Products</CardTitle>
            <button onClick={() => navigate("/products")} className="text-xs text-primary hover:underline flex items-center gap-1">View All <ExternalLink className="h-3 w-3" /></button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-10 bg-muted animate-pulse rounded" />)}</div>
            ) : topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground">No product data</p>
            ) : (
              <div className="space-y-3">
                {topProducts.map((product, i) => (
                  <div key={product._id} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                    <span className="text-xs text-muted-foreground w-5 flex-shrink-0">#{i + 1}</span>
                    {product.image && <img src={product.image} alt={product.title} className="w-8 h-8 rounded object-cover flex-shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/products/view/${product.productCode || product._id}`}
                        className="text-sm font-medium hover:text-primary transition-colors flex items-center gap-1 group truncate"
                      >
                        <span className="truncate">{product.title}</span>
                        <ExternalLink className="h-3 w-3 text-muted-foreground group-hover:text-primary flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </Link>
                      <p className="text-xs text-muted-foreground">{product.qty} sold · {product.orders} orders</p>
                    </div>
                    <span className="text-sm font-medium flex-shrink-0">{formatCurrency(product.revenue)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
