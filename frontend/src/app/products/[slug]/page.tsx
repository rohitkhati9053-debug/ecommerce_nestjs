import type { Metadata } from 'next';
import { AddToCart } from '@/components/add-to-cart';
import { publicApi } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import type { Product } from '@/types';

export const dynamic = 'force-dynamic';
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const product = await publicApi<Product>(`/products/${slug}`);
    return { title: product.name, description: product.description.slice(0, 155) };
  } catch {
    return { title: 'Product' };
  }
}
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await publicApi<Product>(`/products/${slug}`);
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:gap-16 lg:px-8">
      <div className="overflow-hidden rounded-md bg-gray-100">
        <img
          src={product.images[0] || 'https://picsum.photos/seed/product/900'}
          alt={product.name}
          className="aspect-square w-full object-cover"
        />
      </div>
      <div className="md:py-5">
        <p className="text-sm font-semibold text-primary">{product.category.name}</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{product.name}</h1>
        <div className="mt-5 flex items-center gap-4">
          <span className="text-2xl font-semibold">{formatCurrency(product.price)}</span>
          <span className="text-sm text-muted">★ {product.rating.toFixed(1)}</span>
        </div>
        <p className="mt-7 leading-8 text-muted">{product.description}</p>
        <p
          className={`mt-6 text-sm font-semibold ${product.stock ? 'text-green-700' : 'text-red-700'}`}
        >
          {product.stock ? `${product.stock} in stock` : 'Out of stock'}
        </p>
        <AddToCart productId={product._id} stock={product.stock} />
      </div>
    </div>
  );
}
