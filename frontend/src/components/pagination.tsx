import Link from 'next/link';

export function Pagination({
  page,
  totalPages,
  params,
}: {
  page: number;
  totalPages: number;
  params: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;
  const href = (next: number) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value && key !== 'page') query.set(key, value);
    });
    query.set('page', String(next));
    return `/products?${query}`;
  };
  return (
    <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-3">
      <Link
        aria-disabled={page <= 1}
        className={`rounded-md border px-4 py-2 text-sm font-medium ${page <= 1 ? 'pointer-events-none text-gray-300' : 'hover:border-primary hover:text-primary'}`}
        href={href(page - 1)}
      >
        Previous
      </Link>
      <span className="text-sm text-muted">
        Page {page} of {totalPages}
      </span>
      <Link
        aria-disabled={page >= totalPages}
        className={`rounded-md border px-4 py-2 text-sm font-medium ${page >= totalPages ? 'pointer-events-none text-gray-300' : 'hover:border-primary hover:text-primary'}`}
        href={href(page + 1)}
      >
        Next
      </Link>
    </nav>
  );
}
