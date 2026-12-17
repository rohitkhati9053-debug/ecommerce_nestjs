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
      detail: 'Delivered and completed',
      icon: IndianRupee,
      tone: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Orders',
      value: String(overview.totalOrders),
      detail: `${overview.pendingOrders} awaiting action`,
      icon: ShoppingCart,
      tone: 'bg-violet-50 text-violet-700',
    },
    {
      label: 'Customers',
      value: String(overview.totalUsers),
      detail: `${overview.orderingUsers} have ordered`,
      icon: Users,
      tone: 'bg-cyan-50 text-cyan-700',
    },
    {
      label: 'Active customers',
      value: String(overview.activeUsers),
      detail: 'Ordered in last 30 days',
      icon: PackageCheck,
      tone: 'bg-indigo-50 text-indigo-700',
    },
    {
      label: 'Low stock',
      value: String(overview.lowStockProducts),
      detail: '5 or fewer units',
      icon: AlertTriangle,
      tone: 'bg-amber-50 text-amber-700',
    },
  ];

  return (
    <div className="mt-7 space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {cards.map(({ label, value, detail, icon: Icon, tone }) => (
          <article
            key={label}
            className="group rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md"
          >
            <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}>
              <Icon size={20} />
            </span>
            <p className="mt-5 text-sm font-medium text-muted">{label}</p>
            <p className="mt-1 truncate text-2xl font-bold tracking-tight" title={value}>
              {value}
            </p>
            <p className="mt-2 text-xs leading-5 text-muted">{detail}</p>
          </article>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="flex justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-primary">Performance</p>
              <h2 className="mt-1 text-xl font-bold">Sales overview</h2>
              <p className="mt-1 text-sm text-muted">Last 14 days</p>
            </div>
            <div className="rounded-lg bg-slate-50 px-4 py-3 text-right text-sm">
              <p className="text-muted">Average order</p>
              <p className="mt-1 font-bold">{formatCurrency(overview.averageOrderValue)}</p>
            </div>
          </div>
          <div className="mt-8 flex h-64 items-end gap-2 border-b border-gray-200 bg-[linear-gradient(to_bottom,transparent_24%,#e5e7eb_25%,transparent_26%,transparent_49%,#e5e7eb_50%,transparent_51%,transparent_74%,#e5e7eb_75%,transparent_76%)]">
            {analytics.salesByDay.map((day) => (
              <div key={day.date} className="group flex h-full min-w-0 flex-1 items-end">
                <div
                  className="w-full rounded-t-md bg-gradient-to-t from-blue-700 to-blue-400 transition-all duration-300 group-hover:from-blue-800 group-hover:to-blue-500"
                  style={{
                    height: `${day.sales ? Math.max((day.sales / maxSales) * 100, 5) : 2}%`,
                  }}
                  title={`${day.date}: ${formatCurrency(day.sales)}, ${day.orders} orders`}
                />
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between text-xs text-muted">
            <span>{analytics.salesByDay[0]?.date}</span>
            <span>{analytics.salesByDay.at(-1)?.date}</span>
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-7">
          <p className="text-sm font-semibold text-primary">Fulfilment</p>
          <h2 className="mt-1 text-xl font-bold">Order pipeline</h2>
          <p className="mt-1 text-sm text-muted">Current status and value</p>
          <div className="mt-6 space-y-3">
            {analytics.statusBreakdown.length === 0 ? (
              <p className="py-8 text-center text-muted">No orders yet.</p>
            ) : (
              analytics.statusBreakdown.map((row) => (
                <div
                  key={row.status}
                  className="flex items-center justify-between gap-4 rounded-lg border border-gray-100 bg-slate-50/70 px-4 py-3"
                >
                  <OrderStatusBadge status={row.status} />
                  <div className="text-right">
                    <p className="font-semibold">{row.count} orders</p>
                    <p className="text-xs text-muted">{formatCurrency(row.value)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-7">
        <div className="flex justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-primary">Best performers</p>
            <h2 className="mt-1 text-xl font-bold">Top products</h2>
            <p className="mt-1 text-sm text-muted">Ranked by sales value</p>
          </div>
          <p className="text-sm font-medium text-muted">{overview.unitsSold} units sold</p>
        </div>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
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
                <tr key={product.productId} className="hover:bg-slate-50">
                  <td className="py-4 text-muted">{index + 1}</td>
                  <td className="py-4 font-semibold">{product.name}</td>
                  <td className="py-4 text-right">{product.quantity}</td>
                  <td className="py-4 text-right font-semibold">{formatCurrency(product.sales)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
