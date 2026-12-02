'use client';
import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from './ui/input';
import type { Category } from '@/types';

interface FilterValues {
  search?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
}
export function ProductFilters({
  categories,
  values,
}: {
  categories: Category[];
  values: FilterValues;
}) {
  const router = useRouter();
  const [minPrice, setMinPrice] = useState(values.minPrice ?? '');
  const [maxPrice, setMaxPrice] = useState(values.maxPrice ?? '');
  const navigate = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(window.location.search);
      Object.entries(updates).forEach(([key, value]) =>
        value ? params.set(key, value) : params.delete(key),
      );
      params.delete('page');
      router.push(`/products?${params}`);
    },
    [router],
  );
  return (
    <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
      <div>
        <label htmlFor="category" className="mb-2 block text-sm font-semibold">
          Category
        </label>
        <select
          id="category"
          value={values.category ?? ''}
          onChange={(event) => navigate({ category: event.target.value })}
          className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 pr-10 text-base"
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category._id} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold">Price range</p>
        <div className="grid grid-cols-2 gap-2">
          <Input
            aria-label="Minimum price"
            inputMode="decimal"
            value={minPrice}
            onChange={(event) => setMinPrice(event.target.value)}
            placeholder="Min"
          />
          <Input
            aria-label="Maximum price"
            inputMode="decimal"
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value)}
            placeholder="Max"
          />
        </div>
        <button
          onClick={() => navigate({ minPrice, maxPrice })}
          className="mt-3 text-sm font-semibold text-primary"
        >
          Apply price
        </button>
      </div>
      <div>
        <label htmlFor="sort" className="mb-2 block text-sm font-semibold">
          Sort by
        </label>
        <select
          id="sort"
          value={values.sort ?? 'newest'}
          onChange={(event) => navigate({ sort: event.target.value })}
          className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 pr-10 text-base"
        >
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="rating">Top rated</option>
        </select>
      </div>
    </aside>
  );
}
