import Link from 'next/link';
import { cookies } from 'next/headers';
import { ProductCard } from '@/components/product-card';
import { serverApi } from '@/lib/server-api';
import { formatCurrency } from '@/lib/utils';
import type { Category, Product, ProductPage } from '@/types';

export const dynamic = 'force-dynamic';
export default async function HomePage() {
  const hasSession = Boolean((await cookies()).get('access_token')?.value);
  let categories: Category[] = [];
  let products: ProductPage = { data: [], total: 0, page: 1, limit: 8, totalPages: 0 };
  let featuredProducts: ProductPage = {
    data: [],
    total: 0,
    page: 1,
    limit: 16,
    totalPages: 0,
  };
  let catalogUnavailable = false;

  try {
    [categories, products, featuredProducts] = await Promise.all([
      serverApi<Category[]>('/categories'),
      serverApi<ProductPage>('/products?sort=newest&limit=8'),
      serverApi<ProductPage>('/products?sort=rating&limit=16'),
    ]);
  } catch (error) {
    catalogUnavailable = true;
    console.error('Unable to load the storefront catalog:', error);
  }

  const heroProduct = featuredProducts.data[0] ?? products.data[0];
  const editorialProducts = featuredProducts.data.reduce<Product[]>((items, product) => {
    if (
      product._id !== heroProduct?._id &&
      !items.some((item) => item.category._id === product.category._id) &&
      items.length < 3
    ) {
      items.push(product);
    }
    return items;
  }, []);

  if (editorialProducts.length < 3) {
    for (const product of featuredProducts.data) {
      if (
        product._id !== heroProduct?._id &&
        !editorialProducts.some((item) => item._id === product._id)
      ) {
        editorialProducts.push(product);
      }
      if (editorialProducts.length === 3) break;
    }
  }

  return (
    <>
      {catalogUnavailable ? (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-900">
          The product catalog is temporarily unavailable. Please refresh the page in a moment.
        </div>
      ) : null}
      <section className="mx-auto max-w-[90rem] px-4 pb-6 pt-5 sm:px-6 lg:px-8">
        <div className="relative isolate overflow-hidden rounded-2xl bg-[#e9edf5]">
          <div className="grid min-h-[32rem] items-center md:grid-cols-[0.9fr_1.1fr] lg:min-h-[38rem]">
            <div className="relative z-10 px-7 py-14 sm:px-12 lg:px-16">
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-primary">
                The PlainShop edit
              </p>
              <h1 className="mt-5 max-w-2xl text-4xl font-bold leading-[0.98] tracking-[-0.04em] text-ink sm:text-6xl lg:text-7xl">
                Fresh finds.
                <br />
                Easy choices.
              </h1>
              <p className="mt-7 max-w-lg text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
                Top-rated essentials, standout pieces and useful everyday products—clearly priced
                and ready to explore.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link
                  href="/products"
                  prefetch={hasSession ? undefined : false}
                  className="inline-flex min-h-12 items-center rounded-md bg-ink px-7 py-3 text-sm font-semibold text-white hover:-translate-y-0.5 hover:bg-primary"
                >
                  Shop the collection
                </Link>
                {heroProduct ? (
                  <Link
                    href={`/products/${heroProduct.slug}`}
                    className="text-sm font-semibold text-ink underline decoration-gray-400 underline-offset-4 hover:text-primary"
                  >
                    View featured product
                  </Link>
                ) : null}
              </div>
            </div>
            <div className="relative h-[22rem] self-stretch md:h-full">
              <div className="absolute inset-y-0 left-0 z-10 hidden w-24 bg-gradient-to-r from-[#e9edf5] to-transparent md:block" />
              <img
                src={
                  heroProduct?.images[0] ??
                  'https://picsum.photos/seed/plainshop-editorial/1200/1000'
                }
                alt={heroProduct?.name ?? 'Featured PlainShop collection'}
                className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.02]"
              />
              {heroProduct ? (
                <div className="absolute bottom-5 right-5 z-20 max-w-[15rem] rounded-lg bg-white/95 px-5 py-4 shadow-lg backdrop-blur">
                  <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                    Top rated
                  </p>
                  <p className="mt-1 font-semibold text-ink">{heroProduct.name}</p>
                  <p className="mt-1 text-sm text-muted">{formatCurrency(heroProduct.price)}</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {editorialProducts.length > 0 ? (
        <section className="mx-auto max-w-[90rem] px-4 py-6 sm:px-6 lg:px-8">
          <div className="mb-7 flex items-end justify-between gap-5">
            <div>
              <p className="text-sm font-semibold text-primary">Curated for today</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                Explore the highlights
              </h2>
            </div>
            <p className="hidden max-w-sm text-right text-sm leading-6 text-muted md:block">
              Shop standout products from some of our most-loved categories.
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {editorialProducts.map((product) => (
              <Link
                key={product._id}
                href={`/products/${product.slug}`}
                className="group relative isolate min-h-[30rem] overflow-hidden rounded-lg bg-gray-100 sm:min-h-[36rem]"
              >
                <img
                  src={product.images[0] || 'https://picsum.photos/seed/plainshop-story/800/1000'}
                  alt={product.name}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.045]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-black/10 transition-colors duration-500 group-hover:from-black/85" />
                <div className="absolute inset-x-0 bottom-0 z-10 p-6 text-white sm:p-8">
                  <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/80">
                    {product.category.name}
                  </p>
                  <h3 className="mt-3 text-3xl font-bold leading-tight tracking-tight">
                    {product.name}
                  </h3>
                  <div className="mt-5 flex items-center justify-between border-t border-white/30 pt-4 text-sm">
                    <span className="font-semibold">Explore this pick</span>
                    <span className="text-white/80">★ {product.rating.toFixed(1)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {!hasSession ? (
        <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
          <div className="rounded-xl border border-gray-200 bg-gray-50 px-6 py-12">
            <h2 className="text-2xl font-bold">Shop now. Sign in at checkout.</h2>
            <p className="mx-auto mt-3 max-w-lg leading-7 text-muted">
              Browse every product and build your cart without an account. We will ask you to log in
              only when you are ready to place the order.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/login"
                className="rounded-md bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-md border border-gray-300 bg-white px-6 py-3 text-sm font-semibold hover:border-gray-400"
              >
                Create an account
              </Link>
            </div>
          </div>
        </section>
      ) : null}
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
        <div className="flex flex-wrap gap-3">
          {categories.map((category) => (
            <Link
              key={category._id}
              href={`/products?category=${category.slug}`}
              className="rounded-full border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-ink hover:-translate-y-0.5 hover:border-primary hover:text-primary hover:shadow-sm"
            >
              {category.name}
            </Link>
          ))}
          {!catalogUnavailable && categories.length === 0 ? (
            <p className="text-sm text-muted">No categories are available yet.</p>
          ) : null}
        </div>
      </section>

      <section className="mx-auto max-w-[90rem] px-4 pb-20 pt-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-primary">Just added</p>
            <h2 className="mt-2 text-3xl font-bold">Latest products</h2>
          </div>
          <Link href="/products?sort=newest" className="text-sm font-semibold text-primary">
            See all new arrivals
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-7">
          {products.data.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
          {!catalogUnavailable && products.data.length === 0 ? (
            <p className="text-sm text-muted">No products are available yet.</p>
          ) : null}
        </div>
      </section>
    </>
  );
}
