'use client';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { formatCurrency } from '@/lib/utils';
import type { Product } from '@/types';

const key = 'plainshop-wishlist';
export function ProductCard({ product }: { product: Product }) {
  const saved = useSyncExternalStore(
    (notify) => {
      window.addEventListener('wishlist-change', notify);
      window.addEventListener('storage', notify);
      return () => {
        window.removeEventListener('wishlist-change', notify);
        window.removeEventListener('storage', notify);
      };
    },
    () => (JSON.parse(localStorage.getItem(key) ?? '[]') as string[]).includes(product._id),
    () => false,
  );
  const toggle = () => {
    const ids = JSON.parse(localStorage.getItem(key) ?? '[]') as string[];
    const next = saved ? ids.filter((id) => id !== product._id) : [...ids, product._id];
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event('wishlist-change'));
  };
  return (
    <article className="group relative transition-transform duration-300 ease-out hover:-translate-y-1">
      <Link
        href={`/products/${product.slug}`}
        className="relative block overflow-hidden rounded-md bg-gray-100"
      >
        <img
          src={product.images[0] || 'https://picsum.photos/seed/product/800'}
          alt={product.name}
          className="aspect-square w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
        />
        {product.stock === 0 && (
          <span className="absolute inset-x-3 bottom-3 rounded-md bg-ink/90 px-3 py-2 text-center text-sm font-semibold text-white">
            Out of stock
          </span>
        )}
      </Link>
      <button
        onClick={toggle}
        aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
        className="absolute right-3 top-3 rounded-full bg-white p-2 shadow-sm transition-transform duration-200 hover:scale-110 active:scale-95"
      >
        <Heart size={19} className={saved ? 'fill-primary text-primary' : 'text-ink'} />
      </button>
      <div className="pt-4">
        <p className="mb-1 text-sm text-muted">{product.category?.name}</p>
        <Link
          href={`/products/${product.slug}`}
          className="font-semibold text-ink hover:text-primary"
        >
          {product.name}
        </Link>
        <div className="mt-2 flex items-center justify-between">
          <span className="font-semibold">{formatCurrency(product.price)}</span>
          <span className="text-sm text-muted">★ {product.rating.toFixed(1)}</span>
        </div>
        {product.stock > 0 && product.stock <= 5 && (
          <p className="mt-2 text-xs font-semibold text-amber-700">Only {product.stock} left</p>
        )}
      </div>
    </article>
  );
}
