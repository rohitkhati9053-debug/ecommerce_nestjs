'use client';

import {
  Check,
  ChevronRight,
  Clock3,
  PackageCheck,
  Search,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { Button } from '@/components/ui/button';
import { Loader } from '@/components/ui/loader';
import { api } from '@/lib/api';
import { subscribeToOrderStatus } from '@/lib/order-events';
import { formatCurrency } from '@/lib/utils';
import type { Order } from '@/types';

const activeStatuses: Order['status'][] = ['pending', 'confirmed', 'shipped'];
const progressStatuses: Order['status'][] = ['pending', 'confirmed', 'shipped', 'delivered'];

function OrderProgress({ status }: { status: Order['status'] }) {
  if (status === 'cancelled' || status === 'failed') {
    return (
      <p className="mt-4 text-sm text-muted">
        {status === 'cancelled'
          ? 'This order was cancelled.'
          : 'This order could not be processed.'}
      </p>
    );
  }
  const normalized = status === 'completed' ? 'delivered' : status;
  const currentIndex = progressStatuses.indexOf(normalized);
  return (
    <div className="mt-5 flex items-start" aria-label={`Order progress: ${status}`}>
      {progressStatuses.map((step, index) => {
        const reached = index <= currentIndex;
        return (
          <div key={step} className="flex min-w-0 flex-1 items-start last:flex-none">
            <div className="flex min-w-0 flex-col items-center">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                  reached ? 'bg-primary text-white' : 'bg-gray-100 text-gray-400'
                }`}
              >
                {reached ? <Check size={14} strokeWidth={3} /> : index + 1}
              </span>
              <span
                className={`mt-1.5 hidden text-[11px] capitalize sm:block ${reached ? 'font-medium text-ink' : 'text-muted'}`}
              >
                {step}
              </span>
            </div>
            {index < progressStatuses.length - 1 && (
              <span
                className={`mt-2.5 h-0.5 min-w-4 flex-1 ${index < currentIndex ? 'bg-primary' : 'bg-gray-200'}`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');
  const [live, setLive] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Order['status']>('all');

  const loadOrders = useCallback(async () => {
    setError('');
    try {
      setOrders(await api<Order[]>('/orders'));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load orders');
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadOrders();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadOrders]);

  useEffect(
    () =>
      subscribeToOrderStatus(({ orderId, status }) => {
        setOrders(
          (current) =>
            current?.map((order) => (order._id === orderId ? { ...order, status } : order)) ??
            current,
        );
      }, setLive),
    [],
  );

  const summary = useMemo(() => {
    const data = orders ?? [];
    return {
      total: data.length,
      active: data.filter((order) => activeStatuses.includes(order.status)).length,
      delivered: data.filter((order) => ['delivered', 'completed'].includes(order.status)).length,
      spent: data
        .filter((order) => !['cancelled', 'failed'].includes(order.status))
        .reduce((sum, order) => sum + order.total, 0),
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return (orders ?? []).filter((order) => {
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      const searchable = [
        order._id,
        order.shippingAddress.fullName,
        order.shippingAddress.city,
        ...order.items.map((item) => item.name),
      ]
        .join(' ')
        .toLowerCase();
      return matchesStatus && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [orders, query, statusFilter]);

  const refresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  if (!orders && !error) return <Loader />;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Order history</p>
          <h1 className="mt-2 text-3xl font-bold">Your orders</h1>
          <p className="mt-2 text-sm text-muted" aria-live="polite">
            {live ? 'Live status updates are on' : 'Connecting live status updates…'}
          </p>
        </div>
        <Button variant="outline" loading={refreshing} onClick={() => void refresh()}>
          Refresh orders
        </Button>
      </div>

      {orders && orders.length > 0 && (
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Total orders', value: summary.total, icon: ShoppingBag },
            { label: 'In progress', value: summary.active, icon: Clock3 },
            { label: 'Delivered', value: summary.delivered, icon: PackageCheck },
            { label: 'Valid order value', value: formatCurrency(summary.spent), icon: Truck },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-xl border border-gray-200 p-5 shadow-sm">
              <div className="flex items-center gap-3 text-muted">
                <Icon size={19} />
                <p className="text-sm font-medium">{label}</p>
              </div>
              <p className="mt-3 text-2xl font-bold">{value}</p>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="mt-8 rounded-lg border border-red-200 bg-red-50 p-5">
          <p className="font-medium text-red-700">{error}</p>
          <button
            onClick={() => void refresh()}
            className="mt-2 text-sm font-semibold text-red-700"
          >
            Try again
          </button>
        </div>
      )}

      {orders?.length === 0 && !error && (
        <div className="mt-10 rounded-xl border border-gray-200 py-16 text-center">
          <ShoppingBag className="mx-auto text-gray-300" size={40} />
          <h2 className="mt-5 text-xl font-semibold">No orders yet</h2>
          <p className="mt-2 text-sm text-muted">
            Your placed orders and their status will appear here.
          </p>
          <Link href="/products" className="mt-5 inline-block font-semibold text-primary">
            Start shopping
          </Link>
        </div>
      )}

      {orders && orders.length > 0 && (
        <div className="mt-8 flex flex-col gap-3 rounded-xl border-none border-gray-200 bg-gray-50 p-3 sm:flex-row">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 focus-within:border-gray-500">
            <Search size={18} className="shrink-0 text-muted" />
            <span className="sr-only">Search your orders</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by product, order ID, name or city"
              className="h-11 min-w-0 flex-1 bg-transparent text-sm focus:outline-none focus:ring-0"
            />
          </label>
          <select
            aria-label="Filter orders by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'all' | Order['status'])}
            className="h-11 rounded-lg border border-gray-300 bg-white px-3 pr-10 text-sm font-medium"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      )}

      {orders && orders.length > 0 && filteredOrders.length === 0 && (
        <div className="mt-6 rounded-xl border border-dashed border-gray-300 py-12 text-center">
          <p className="font-semibold">No matching orders</p>
          <p className="mt-2 text-sm text-muted">Try a different search or status filter.</p>
          <button
            onClick={() => {
              setQuery('');
              setStatusFilter('all');
            }}
            className="mt-4 text-sm font-semibold text-primary"
          >
            Clear filters
          </button>
        </div>
      )}

      <div className="mt-8 space-y-5">
        {filteredOrders.map((order) => (
          <article
            key={order._id}
            className="overflow-hidden rounded-xl border border-gray-200 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 bg-gray-50 px-5 py-4 sm:px-6">
              <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">
                    Order placed
                  </p>
                  <p className="mt-1 font-medium">
                    {new Date(order.createdAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">Total</p>
                  <p className="mt-1 font-semibold">{formatCurrency(order.total)}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">Order ID</p>
                  <p className="mt-1 font-medium">#{order._id.slice(-8).toUpperCase()}</p>
                </div>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>
            <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1fr_280px]">
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-3">
                    {order.items.slice(0, 4).map((item) => (
                      <img
                        key={`${order._id}-${item.product}`}
                        src={item.image}
                        alt=""
                        className="h-14 w-14 rounded-lg border-2 border-white bg-gray-100 object-cover"
                      />
                    ))}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {order.items.map((item) => item.name).join(', ')}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {order.items.reduce((sum, item) => sum + item.quantity, 0)} items · Cash on
                      delivery
                    </p>
                  </div>
                </div>
                <OrderProgress status={order.status} />
              </div>
              <div className="flex flex-col justify-center border-t pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Delivering to
                </p>
                <p className="mt-2 text-sm font-medium">
                  {order.shippingAddress.fullName} · {order.shippingAddress.city}
                </p>
                <Link
                  href={`/orders/${order._id}`}
                  className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary"
                >
                  View order details <ChevronRight size={16} />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
