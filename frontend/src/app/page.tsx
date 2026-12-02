import Link from 'next/link';
import { ProductCard } from '@/components/product-card';
import { publicApi } from '@/lib/api';
import type { Category, ProductPage } from '@/types';

export const dynamic = 'force-dynamic';
export default async function HomePage() {
  const [categories, products] = await Promise.all([
    publicApi<Category[]>('/categories'),
    publicApi<ProductPage>('/products?sort=newest&limit=8'),
  ]);
  return (
    <>
      <section className="border-b border-gray-200">
        <div className="mx-auto grid max-w-[90rem] gap-10 px-4 py-20 sm:px-6 md:grid-cols-2 md:items-center md:py-28 lg:px-8">
          <div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-primary">
              Everyday essentials
            </p>
            <h1 className="max-w-xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              Good products.
              <br />
              No unnecessary fuss.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-muted">
              A clear, dependable shop for useful things. Browse carefully selected products with
              straightforward pricing.
            </p>
            <Link
              href="/products"
              className="mt-8 inline-flex min-h-11 items-center rounded-md bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Shop all products
            </Link>
          </div>
          <div className="overflow-hidden rounded-md bg-gray-100">
            <img
              src={products.data[0]?.images[0] ?? 'https://picsum.photos/seed/plainshop/1000/800'}
              alt="Featured everyday products"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-[90rem] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="text-sm font-semibold text-primary">Browse by category</p>
            <h2 className="mt-2 text-3xl font-bold">Find what you need</h2>
          </div>
          <Link href="/products" className="hidden text-sm font-semibold text-primary sm:block">
            View everything
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((category) => (
            <Link
              key={category._id}
              href={`/products?category=${category.slug}`}
              className="rounded-md border border-gray-200 p-5 hover:border-primary"
            >
              <h3 className="font-semibold">{category.name}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{category.description}</p>
            </Link>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-[90rem] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-sm font-semibold text-primary">Just added</p>
          <h2 className="mt-2 text-3xl font-bold">Latest products</h2>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-7">
          {products.data.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      </section>
    </>
  );
}
