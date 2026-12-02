'use client';
import Link from 'next/link';
import { LoaderCircle, Minus, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader } from '@/components/ui/loader';
import { Toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { useStore } from '@/store/use-store';
import type { Cart } from '@/types';

export default function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const setCount = useStore((state) => state.setCartCount);
  const load = useCallback(
    () =>
      api<Cart>('/cart')
        .then((next) => {
          setCart(next);
          setCount(next.itemCount);
        })
        .catch((caught) => {
          setCart({ _id: '', items: [], subtotal: 0, itemCount: 0 });
          setError(caught instanceof Error ? caught.message : 'Could not load cart');
        }),
    [setCount],
  );
  useEffect(() => {
    void load();
  }, [load]);
  const update = async (productId: string, quantity: number) => {
    if (updatingId) return;
    setUpdatingId(productId);
    try {
      const next = await api<Cart>(`/cart/items/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      });
      setCart(next);
      setCount(next.itemCount);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update cart');
    } finally {
      setUpdatingId(null);
    }
  };
  const remove = async (productId: string) => {
    const next = await api<Cart>(`/cart/items/${productId}`, { method: 'DELETE' });
    setCart(next);
    setCount(next.itemCount);
  };
  if (!cart) return <Loader />;
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold">Your cart</h1>
      {cart.items.length === 0 ? (
        <div className="mt-10 rounded-md border border-gray-200 py-20 text-center">
          <h2 className="text-xl font-semibold">Your cart is empty</h2>
          <p className="mt-2 text-muted">Add something useful and it will appear here.</p>
          <Link
            href="/products"
            className="mt-6 inline-flex rounded-md bg-primary px-5 py-3 text-sm font-semibold text-white"
          >
            Browse products
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_340px]">
          <div className="divide-y divide-gray-200">
            {cart.items.map((item) => (
              <article
                key={item.product._id}
                className="grid grid-cols-[88px_1fr] gap-4 py-5 first:pt-0 sm:grid-cols-[112px_1fr_auto]"
              >
                <img
                  src={item.product.images[0]}
                  alt={item.product.name}
                  className="aspect-square w-full rounded-md bg-gray-100 object-cover"
                />
                <div>
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="font-semibold hover:text-primary"
                  >
                    {item.product.name}
                  </Link>
                  <p className="mt-1 text-sm text-muted">{formatCurrency(item.priceAtAdd)}</p>
                  <div className="mt-4 flex h-10 w-fit items-center rounded-md border">
                    <button
                      aria-label="Decrease"
                      disabled={item.quantity <= 1 || updatingId === item.product._id}
                      onClick={() => update(item.product._id, item.quantity - 1)}
                      className="px-3 disabled:opacity-30"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="flex w-8 items-center justify-center text-sm">
                      {updatingId === item.product._id ? (
                        <LoaderCircle size={15} className="animate-spin" />
                      ) : (
                        item.quantity
                      )}
                    </span>
                    <button
                      aria-label="Increase"
                      disabled={item.quantity >= item.product.stock || updatingId === item.product._id}
                      onClick={() => update(item.product._id, item.quantity + 1)}
                      className="px-3 disabled:opacity-30"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {item.product.stock <= 1 ? 'Only 1 available' : `${item.product.stock} available`}
                  </p>
                </div>
                <div className="col-start-2 flex items-center justify-between sm:col-start-3 sm:block sm:text-right">
                  <p className="font-semibold">{formatCurrency(item.priceAtAdd * item.quantity)}</p>
                  <button
                    onClick={() => remove(item.product._id)}
                    className="mt-0 inline-flex items-center gap-1 text-sm text-red-600 sm:mt-5"
                  >
                    <Trash2 size={16} /> Remove
                  </button>
                </div>
              </article>
            ))}
          </div>
          <aside className="h-fit rounded-md border border-gray-200 p-6">
            <h2 className="text-lg font-semibold">Order summary</h2>
            <div className="mt-5 flex justify-between text-sm">
              <span className="text-muted">Subtotal</span>
              <span className="font-semibold">{formatCurrency(cart.subtotal)}</span>
            </div>
            <p className="mt-4 border-t pt-4 text-sm text-muted">
              Shipping is confirmed when the order is placed.
            </p>
            <Link href="/checkout">
              <Button className="mt-6 w-full">Checkout</Button>
            </Link>
          </aside>
        </div>
      )}
      {error && <Toast message={error} type="error" onClose={() => setError('')} />}
    </div>
  );
}
