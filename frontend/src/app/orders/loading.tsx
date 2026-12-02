import { Loader } from '@/components/ui/loader';

export default function OrdersLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="h-4 w-28 animate-pulse rounded bg-gray-200" />
      <div className="mt-3 h-9 w-52 animate-pulse rounded bg-gray-200" />
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-28 animate-pulse rounded-xl bg-gray-100" />
        ))}
      </div>
      <Loader label="Loading your order history…" />
    </div>
  );
}
