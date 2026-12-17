'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ProductCard } from '@/components/product-card';
import type { Product } from '@/types';

export function RelatedProductsCarousel({ products }: { products: Product[] }) {
  const carousel = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(products.length > 1);

  const updateControls = () => {
    const element = carousel.current;
    if (!element) return;

    setCanScrollLeft(element.scrollLeft > 2);
    setCanScrollRight(element.scrollLeft + element.clientWidth < element.scrollWidth - 2);
  };

  useEffect(() => {
    const element = carousel.current;
    if (!element) return;

    updateControls();
    const observer = new ResizeObserver(updateControls);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const scroll = (direction: -1 | 1) => {
    const element = carousel.current;
    if (!element) return;

    element.scrollBy({
      left: direction * Math.max(element.clientWidth * 0.8, 260),
      behavior: 'smooth',
    });
  };

  return (
    <div className="relative">
      <div
        ref={carousel}
        onScroll={updateControls}
        className="related-products-scroll -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:-mx-8 lg:gap-6 lg:px-8"
        aria-label="Related products"
      >
        {products.map((product) => (
          <div
            key={product._id}
            className="w-[72vw] max-w-[17.5rem] flex-none snap-start sm:w-[16rem] lg:w-[17.5rem]"
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>

      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label="Show previous products"
          className="absolute left-1 top-[38%] hidden -translate-y-1/2 rounded-full border border-gray-200 bg-white p-3 text-ink shadow-lg hover:-translate-y-[55%] hover:bg-gray-50 sm:block"
        >
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
      )}
      {canScrollRight && (
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label="Show more products"
          className="absolute right-1 top-[38%] hidden -translate-y-1/2 rounded-full border border-gray-200 bg-white p-3 text-ink shadow-lg hover:-translate-y-[55%] hover:bg-gray-50 sm:block"
        >
          <ChevronRight size={22} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
