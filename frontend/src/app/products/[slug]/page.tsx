import type { Metadata } from 'next';
import { AddToCart } from '@/components/add-to-cart';
import { RelatedProductsCarousel } from '@/components/related-products-carousel';
import { serverApi } from '@/lib/server-api';
import { formatCurrency } from '@/lib/utils';
import type { Product, ProductPage } from '@/types';

export const dynamic = 'force-dynamic';
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const product = await serverApi<Product>(`/products/${slug}`);
    return { title: product.name, description: product.description.slice(0, 155) };
  } catch {
    return { title: 'Product' };
  }
}
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await serverApi<Product>(`/products/${slug}`);
  const relatedResult = await serverApi<ProductPage>(
    `/products?category=${encodeURIComponent(product.category.slug)}&limit=250&sort=rating`,
  );
  const relatedProducts = relatedResult.data.filter((item) => item._id !== product._id);

  return (
    <div className="mx-auto max-w-[90rem] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-2 lg:gap-16">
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
          <AddToCart
            product={{
              _id: product._id,
              name: product.name,
              slug: product.slug,
              images: product.images,
              stock: product.stock,
              price: product.price,
              isActive: product.isActive,
            }}
          />
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-20 border-t border-gray-200 pt-10 sm:mt-24 sm:pt-12">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-primary">More from this category</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                You may also like
              </h2>
            </div>
            <p className="hidden text-sm text-muted sm:block">
              {relatedProducts.length} similar{' '}
              {relatedProducts.length === 1 ? 'product' : 'products'}
            </p>
          </div>
          <RelatedProductsCarousel products={relatedProducts} />
        </section>
      )}
    </div>
  );
}
