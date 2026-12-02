import {
  AlertTriangle,
  IndianRupee,
  PackageCheck,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { formatCurrency } from '@/lib/utils';
import type { AdminAnalytics } from '@/types';

const compactCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);

export function AdminDashboard({ analytics }: { analytics: AdminAnalytics }) {
  const { overview } = analytics;
  const maxSales = Math.max(...analytics.salesByDay.map((day) => day.sales), 1);
  const cards = [
    {
      label: 'Gross sales',
      value: formatCurrency(overview.grossSales),
      detail: 'All valid orders',
      icon: TrendingUp,
      tone: 'bg-blue-50 text-blue-700',
    },
    {
      label: 'Realised revenue',
      value: formatCurrency(overview.revenue),
      detail: 'Delivered & completed',
      icon: IndianRupee,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Orders',
      value: overview.totalOrders.toLocaleString('en-IN'),
      detail: `${overview.pendingOrders} awaiting action`,
      icon: ShoppingCart,
      tone: 'bg-violet-50 text-violet-700',
    },
    {
      label: 'Customers',
      value: overview.totalUsers.toLocaleString('en-IN'),
      detail: `${overview.orderingUsers} have ordered`,
      icon: Users,
      tone: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Active customers',
      value: overview.activeUsers.toLocaleString('en-IN'),
      detail: 'Ordered in last 30 days',
      icon: PackageCheck,
      tone: 'bg-cyan-50 text-cyan-700',
    },
    {
      label: 'Low stock',
      value: overview.lowStockProducts.toLocaleString('en-IN'),
      detail: '5 or fewer units left',
      icon: AlertTriangle,
      tone: overview.lowStockProducts ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-600',
    },
  ];

  return (
    <div className="mt-8 space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {cards.map(({ label, value, detail, icon: Icon, tone }) => (
          <div key={label} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${tone}`}>
              <Icon size={20} />
            </div>
            <p className="mt-5 text-sm font-medium text-muted">{label}</p>
            <p className="mt-1 truncate text-2xl font-bold tracking-tight" title={value}>
              {value}
            </p>
            <p className="mt-2 text-xs text-muted">{detail}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)]">
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Sales overview</h2>
              <p className="mt-1 text-sm text-muted">Valid order value for the last 14 days</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted">Average order value</p>
              <p className="font-semibold">{formatCurrency(overview.averageOrderValue)}</p>
            </div>
          </div>
          <div className="mt-8 flex h-64 items-end gap-2 border-b border-gray-200 sm:gap-3">
            {analytics.salesByDay.map((day) => {
              const height = day.sales ? Math.max((day.sales / maxSales) * 100, 5) : 2;
              return (
                <div key={day.date} className="group flex h-full min-w-0 flex-1 items-end">
                  <div
                    className="relative w-full rounded-t bg-blue-500 transition-colors hover:bg-blue-600"
                    style={{ height: `${height}%` }}
                    title={`${day.date}: ${formatCurrency(day.sales)} from ${day.orders} orders`}
                  >
                    <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-2 py-1 text-xs text-white group-hover:block">
                      {compactCurrency(day.sales)} · {day.orders} orders
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex justify-between text-xs text-muted">
            <span>
              {new Date(`${analytics.salesByDay[0]?.date}T00:00:00`).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
              })}
            </span>
            <span>
              {new Date(
                `${analytics.salesByDay.at(-1)?.date}T00:00:00`,
              ).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </span>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-semibold">Order pipeline</h2>
          <p className="mt-1 text-sm text-muted">Current status across all orders</p>
          <div className="mt-6 space-y-4">
            {analytics.statusBreakdown.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">No order data yet.</p>
            ) : (
              analytics.statusBreakdown.map((row) => (
                <div key={row.status} className="flex items-center justify-between gap-4">
                  <OrderStatusBadge status={row.status} />
                  <div className="min-w-0 text-right">
                    <p className="font-semibold">{row.count} orders</p>
                    <p className="truncate text-xs text-muted">{formatCurrency(row.value)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Top products</h2>
            <p className="mt-1 text-sm text-muted">Ranked by valid sales value</p>
          </div>
          <p className="text-sm text-muted">{overview.unitsSold} units sold</p>
        </div>
        {analytics.topProducts.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">Product sales will appear here.</p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead className="border-b text-muted">
                <tr>
                  <th className="pb-3 font-medium">Rank</th>
                  <th className="pb-3 font-medium">Product</th>
                  <th className="pb-3 text-right font-medium">Units</th>
                  <th className="pb-3 text-right font-medium">Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {analytics.topProducts.map((product, index) => (
                  <tr key={product.productId}>
                    <td className="py-4 text-muted">{index + 1}</td>
                    <td className="py-4 font-semibold">{product.name}</td>
                    <td className="py-4 text-right">{product.quantity}</td>
                    <td className="py-4 text-right font-semibold">
                      {formatCurrency(product.sales)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
