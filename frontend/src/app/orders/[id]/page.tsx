'use client';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { Loader } from '@/components/ui/loader';
import { api } from '@/lib/api';
import { subscribeToOrderStatus } from '@/lib/order-events';
import { formatCurrency } from '@/lib/utils';
import type { Order } from '@/types';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [placed, setPlaced] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [live, setLive] = useState(false);
  useEffect(() => {
    api<Order>(`/orders/${id}`)
      .then((next) => {
        setOrder(next);
        setPlaced(new URLSearchParams(window.location.search).get('placed') === '1');
      })
      .catch((caught) =>
        setError(caught instanceof Error ? caught.message : 'Could not load order'),
      );
  }, [id]);
  useEffect(
    () =>
      subscribeToOrderStatus(({ orderId, status }) => {
        if (orderId === id) setOrder((current) => (current ? { ...current, status } : current));
      }, setLive),
    [id],
  );
  if (!order && !error) return <Loader />;
  if (error) return <p className="mx-auto max-w-4xl px-4 py-12 text-red-600">{error}</p>;
  if (!order) return null;
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="flex flex-col gap-4 border-b pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {placed && (
            <p className="mb-3 font-semibold text-green-700">Order placed successfully.</p>
          )}
          <p className="text-sm text-muted">Order #{order._id.slice(-8).toUpperCase()}</p>
          <h1 className="mt-2 text-3xl font-bold">Order details</h1>
          <p className="mt-2 text-sm text-muted" aria-live="polite">
            {live ? 'Live status updates on' : 'Connecting live updates…'}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>
      <div className="divide-y">
        {order.items.map((item) => (
          <div key={item.product} className="grid grid-cols-[72px_1fr_auto] gap-4 py-5">
            <img
              src={item.image}
              alt={item.name}
              className="aspect-square rounded-md bg-gray-100 object-cover"
            />
            <div>
              <p className="font-semibold">{item.name}</p>
              <p className="mt-1 text-sm text-muted">Quantity {item.quantity}</p>
            </div>
            <p className="font-semibold">{formatCurrency(item.price * item.quantity)}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-8 border-t pt-8 sm:grid-cols-2">
        <div>
          <h2 className="font-semibold">Shipping address</h2>
          <p className="mt-3 text-sm leading-7 text-muted">
            {order.shippingAddress.fullName}
            <br />
            {order.shippingAddress.addressLine1}
            <br />
            {order.shippingAddress.addressLine2 && (
              <>
                {order.shippingAddress.addressLine2}
                <br />
              </>
            )}
            {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
            {order.shippingAddress.postalCode}
            <br />
            {order.shippingAddress.country}
            <br />
            {order.shippingAddress.phone}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-sm text-muted">Payment: Cash on delivery</p>
          {!!order.discount && order.discount > 0 && (
            <>
              <p className="mt-3 text-sm text-muted">Subtotal: {formatCurrency(order.subtotal ?? order.total + order.discount)}</p>
              <p className="mt-1 text-sm font-medium text-green-700">Coupon {order.couponCode}: −{formatCurrency(order.discount)}</p>
            </>
          )}
          <p className="mt-4 text-lg font-semibold">Total: {formatCurrency(order.total)}</p>
        </div>
      </div>
    </div>
  );
}
