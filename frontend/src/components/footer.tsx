import Link from 'next/link';
export function Footer() {
  return (
    <footer className="mt-20 border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-[90rem] flex-col gap-4 px-4 py-10 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p>© {new Date().getFullYear()} PlainShop. Straightforward shopping.</p>
        <div className="flex gap-5">
          <Link href="/products" prefetch={false} className="hover:text-ink">
            Shop
          </Link>
          <Link href="/orders" prefetch={false} className="hover:text-ink">
            Orders
          </Link>
        </div>
      </div>
    </footer>
  );
}
