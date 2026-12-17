'use client';
import { Minus, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ApiError, api } from '@/lib/api';
import { addGuestCartItem } from '@/lib/guest-cart';
import { useStore } from '@/store/use-store';
import type { Cart, CartProduct } from '@/types';
import { Button } from './ui/button';
import { Toast } from './ui/toast';

export function AddToCart({ product }: { product: CartProduct }) {
  const router = useRouter();
  const [isCartPending, startCartTransition] = useTransition();
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const setCount = useStore((state) => state.setCartCount);

  const add = async () => {
    if (loading || added || product.stock === 0) return;

    setLoading(true);

    const minimumSpinnerTime = new Promise<void>((resolve) => {
      setTimeout(resolve, 800);
    });

    try {
      let cart: Cart;
      try {
        cart = await api<Cart>(
          '/cart/items',
          {
            method: 'POST',
            body: JSON.stringify({ productId: product._id, quantity }),
          },
          false,
        );
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) throw error;
        cart = addGuestCartItem(product, quantity);
      }

      await minimumSpinnerTime;

      setCount(cart.itemCount);
      setAdded(true);
      setMessage({ text: 'Added to cart', type: 'success' });
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : 'Could not add item',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };
  const decrease = () => {
    if (quantity > 1) {
      setQuantity((current) => current - 1);
      setAdded(false);
    }
  };
  const increase = () => {
    if (quantity < product.stock) {
      setQuantity((current) => current + 1);
      setAdded(false);
    }
  };
  return (
    <div className="mt-8">
      <div className="mb-4 flex items-center gap-3">
        <span className="text-sm font-semibold">Quantity</span>
        <div className="flex h-11 items-center rounded-md border border-gray-300">
          <button
            aria-label="Decrease quantity"
            disabled={quantity <= 1 || loading}
            onClick={decrease}
            className="px-3 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Minus size={17} />
          </button>
          <span className="w-9 text-center text-sm font-semibold">{quantity}</span>
          <button
            aria-label="Increase quantity"
            disabled={quantity >= product.stock || loading}
            onClick={increase}
            className="px-3 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Plus size={17} />
          </button>
        </div>
        <span className="text-xs text-muted">
          {product.stock <= 1 ? 'Only 1 available' : `Choose up to ${product.stock}`}
        </span>
      </div>
      {added ? (
        <Button
          variant="black"
          disabled={isCartPending}
          loading={isCartPending}
          onClick={() => {
            startCartTransition(() => router.push('/cart'));
          }}
          className="w-full sm:w-auto sm:min-w-52"
        >
          Go to cart
        </Button>
      ) : (
        <Button
          disabled={product.stock === 0 || loading}
          loading={loading}
          onClick={add}
          className="w-full sm:w-auto sm:min-w-52"
        >
          {product.stock === 0 ? 'Out of stock' : 'Add to cart'}
        </Button>
      )}
      {message && (
        <Toast message={message.text} type={message.type} onClose={() => setMessage(null)} />
      )}
    </div>
  );
}
