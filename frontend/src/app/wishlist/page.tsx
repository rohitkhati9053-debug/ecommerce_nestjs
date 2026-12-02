'use client';
import { useEffect, useState } from 'react';
import { Loader } from '@/components/ui/loader';
import { ProductCard } from '@/components/product-card';
import { publicApi } from '@/lib/api';
import type { Product, ProductPage } from '@/types';

export default function WishlistPage() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const load = () => {
      const ids = JSON.parse(localStorage.getItem('plainshop-wishlist') ?? '[]') as string[];
      setError('');
      publicApi<ProductPage>('/products?limit=50')
        .then((page) => setProducts(page.data.filter((product) => ids.includes(product._id))))
        .catch((caught) => {
          setProducts([]);
          setError(caught instanceof Error ? caught.message : 'Could not load wishlist');
        });
    };
    load();
    window.addEventListener('wishlist-change', load);
    return () => window.removeEventListener('wishlist-change', load);
  }, []);
  if (!products) return <Loader />;
  return (
    <div className="mx-auto max-w-[90rem] px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold">Wishlist</h1>
      <p className="mt-3 text-muted">Products you saved for later.</p>
      {error && <p className="mt-6 text-red-600">{error}</p>}
      {products.length ? (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-7">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-md border py-16 text-center">
          <h2 className="text-xl font-semibold">Nothing saved yet</h2>
          <p className="mt-2 text-muted">Use the heart on a product to keep it here.</p>
        </div>
      )}
    </div>
  );
}
