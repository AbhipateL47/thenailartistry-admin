import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Cell, Legend,
} from "recharts";
import { useAnalyticsOverview, useAnalyticsGeography } from "@/features/analytics/hooks/useAnalytics";
import { formatCurrency } from "@/shared/utils/currency";
import { ExternalLink, Download, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

const PRIMARY_SHADES = ["#26b3b3", "#1f9999", "#33c7c7", "#5fd3d3", "#8de0e0", "#b3ecec", "#178080", "#0d6666"];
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

function formatDateLabel(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
}

function exportCSV(filename: string, rows: string[][], headers: string[]) {
  const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function todayStr() { return new Date().toISOString().split("T")[0]; }

export default function Analytics() {
  const navigate = useNavigate();
  const [trendView, setTrendView] = useState<TrendView>("month");
  const [trendOffset, setTrendOffset] = useState(0);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const analyticsParams = (customStart && customEnd)
    ? { startDate: customStart, endDate: customEnd }
    : getTrendParams(trendView, trendOffset);

  const { data: overview, isLoading: overviewLoading } = useAnalyticsOverview(analyticsParams);
  const { data: geography, isLoading: geoLoading } = useAnalyticsGeography(analyticsParams);

  const revenueTrend = overview?.revenueTrend ?? [];
  const topProducts = overview?.topProducts ?? [];
  const paymentMethods = overview?.paymentMethods ?? [];
  const geoData = geography ?? [];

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

  const handleExportRevenueTrend = () => {
    exportCSV("revenue-trend.csv", revenueTrend.map((r) => [r.date, String(r.revenue), String(r.orders)]), ["Date", "Revenue", "Orders"]);
  };

  const handleExportTopProducts = () => {
    exportCSV("top-products.csv", topProducts.map((p) => [p.title, String(p.qty), String(p.orders), String(p.revenue)]), ["Product", "Units Sold", "Orders", "Revenue"]);
  };

  const handleExportGeography = () => {
    exportCSV("geography.csv", geoData.map((g) => [g.state, String(g.orders), String(g.revenue)]), ["State", "Orders", "Revenue"]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <nav className="text-sm text-muted-foreground mb-2">
            <span>Home</span><span className="mx-2">/</span><span className="text-foreground">Analytics</span>
          </nav>
          <h1 className="text-3xl font-semibold">Analytics</h1>
          <p className="text-muted-foreground mt-0.5">Detailed insights for your store</p>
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
        </div>
      </div>

      {/* Revenue + Orders Trend */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Revenue & Orders Trend</CardTitle>
          <button onClick={handleExportRevenueTrend} disabled={revenueTrend.length === 0} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground border border-border px-2.5 py-1.5 rounded-md hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
            <Download className="h-3 w-3" /> Export CSV
          </button>
        </CardHeader>
        <CardContent>
          {overviewLoading ? (
            <div className="h-72 bg-muted animate-pulse rounded" />
          ) : revenueTrend.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-muted-foreground">No data for this period</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={revenueTrend} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="analyticsRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#26b3b3" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#26b3b3" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="analyticsOrdGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5fd3d3" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#5fd3d3" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tickFormatter={formatDateLabel} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis yAxisId="revenue" orientation="left" tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} width={60} />
                <YAxis yAxisId="orders" orientation="right" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} width={30} />
                <Tooltip formatter={(value: number, name: string) => name === "revenue" ? [formatCurrency(value), "Revenue"] : [value, "Orders"]} labelFormatter={formatDateLabel} contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid hsl(var(--border))" }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area yAxisId="revenue" type="monotone" dataKey="revenue" stroke="#26b3b3" strokeWidth={2} fill="url(#analyticsRevGrad)" dot={false} name="revenue" />
                <Area yAxisId="orders" type="monotone" dataKey="orders" stroke="#5fd3d3" strokeWidth={2} fill="url(#analyticsOrdGrad)" dot={false} name="orders" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Geography + Payment Methods */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Orders by State</CardTitle>
            <button onClick={handleExportGeography} disabled={geoData.length === 0} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground border border-border px-2.5 py-1.5 rounded-md hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              <Download className="h-3 w-3" /> Export
            </button>
          </CardHeader>
          <CardContent>
            {geoLoading ? (
              <div className="h-64 bg-muted animate-pulse rounded" />
            ) : geoData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-muted-foreground">No geography data</div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={geoData.slice(0, 10)} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="state" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} width={80} />
                  <Tooltip formatter={(value: number, name: string) => name === "revenue" ? [formatCurrency(value), "Revenue"] : [value, "Orders"]} contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid hsl(var(--border))" }} />
                  <Bar dataKey="orders" name="orders" radius={[0, 4, 4, 0]}>
                    {geoData.slice(0, 10).map((_, i) => <Cell key={i} fill={getShade(i)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Revenue by Payment Method</CardTitle></CardHeader>
          <CardContent>
            {overviewLoading ? (
              <div className="h-64 bg-muted animate-pulse rounded" />
            ) : paymentMethods.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-muted-foreground">No payment data</div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={paymentMethods} margin={{ top: 0, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="method" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} width={55} />
                  <Tooltip formatter={(value: number, name: string) => name === "revenue" ? [formatCurrency(value), "Revenue"] : [value, "Orders"]} contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid hsl(var(--border))" }} />
                  <Bar dataKey="revenue" name="revenue" radius={[4, 4, 0, 0]}>
                    {paymentMethods.map((_, i) => <Cell key={i} fill={getShade(i)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Products Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Top Selling Products</CardTitle>
          <div className="flex items-center gap-2">
            <button onClick={handleExportTopProducts} disabled={topProducts.length === 0} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground border border-border px-2.5 py-1.5 rounded-md hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              <Download className="h-3 w-3" /> Export
            </button>
            <button onClick={() => navigate("/products")} className="flex items-center gap-1.5 text-xs text-primary hover:underline">
              View All <ExternalLink className="h-3 w-3" />
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {overviewLoading ? (
            <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-12 bg-muted animate-pulse rounded" />)}</div>
          ) : topProducts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No product data for this period</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">#</th>
                    <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Product</th>
                    <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground">Units Sold</th>
                    <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground">Orders</th>
                    <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((product, i) => (
                    <tr key={product._id} className="border-b border-border last:border-0 hover:bg-muted/50">
                      <td className="py-3 px-3 text-muted-foreground">{i + 1}</td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          {product.image && <img src={product.image} alt={product.title} className="w-9 h-9 rounded object-cover flex-shrink-0" />}
                          <Link
                            to={`/products/view/${product.productCode || product._id}`}
                            className="font-medium hover:text-primary transition-colors flex items-center gap-1.5 group truncate max-w-[200px]"
                          >
                            <span className="truncate">{product.title}</span>
                            <ExternalLink className="h-3 w-3 text-muted-foreground group-hover:text-primary flex-shrink-0" />
                          </Link>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right">{product.qty}</td>
                      <td className="py-3 px-3 text-right">{product.orders}</td>
                      <td className="py-3 px-3 text-right font-medium">{formatCurrency(product.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Geography Revenue Table */}
      {geoData.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Revenue by State (Full)</CardTitle>
            <button onClick={() => navigate("/customers")} className="flex items-center gap-1.5 text-xs text-primary hover:underline">
              View Customers <ExternalLink className="h-3 w-3" />
            </button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">State</th>
                    <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground">Orders</th>
                    <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground">Revenue</th>
                    <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground">Avg. Order</th>
                  </tr>
                </thead>
                <tbody>
                  {geoData.map((row) => (
                    <tr key={row.state} className="border-b border-border last:border-0 hover:bg-muted/50">
                      <td className="py-2.5 px-3 font-medium">{row.state}</td>
                      <td className="py-2.5 px-3 text-right">{row.orders}</td>
                      <td className="py-2.5 px-3 text-right font-medium">{formatCurrency(row.revenue)}</td>
                      <td className="py-2.5 px-3 text-right text-muted-foreground">{formatCurrency(row.revenue / row.orders)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
