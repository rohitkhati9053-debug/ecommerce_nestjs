import type { Metadata } from 'next';
import { Pagination } from '@/components/pagination';
import { ProductCard } from '@/components/product-card';
import { ProductFilters } from '@/components/product-filters';
import { serverApi } from '@/lib/server-api';
import type { Category, ProductPage } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Products',
  description: 'Browse the complete PlainShop catalog.',
};
type Params = Record<string, string | string[] | undefined>;
export default async function ProductsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const raw = await searchParams;
  const values = Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  ) as Record<string, string | undefined>;
  const query = new URLSearchParams();
  ['search', 'category', 'minPrice', 'maxPrice', 'sort', 'page'].forEach((key) => {
    if (values[key]) query.set(key, values[key]!);
  });
  const [categories, result] = await Promise.all([
    serverApi<Category[]>('/categories'),
    serverApi<ProductPage>(`/products?${query}`),
  ]);
  return (
    <div className="mx-auto max-w-[90rem] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-10">
        <h1 className="text-3xl font-bold sm:text-4xl">All products</h1>
        <p className="mt-3 text-muted">
          {result.total} {result.total === 1 ? 'product' : 'products'} available
        </p>
      </div>
      <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
        <ProductFilters categories={categories} values={values} />
        <div>
          {result.data.length ? (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:gap-x-7">
                {result.data.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
              <Pagination page={result.page} totalPages={result.totalPages} params={values} />
            </>
          ) : (
            <div className="rounded-md border border-gray-200 py-20 text-center">
              <h2 className="text-xl font-semibold">No products found</h2>
              <p className="mt-2 text-muted">Try changing or clearing your filters.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
