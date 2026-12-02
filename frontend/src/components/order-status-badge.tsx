import type { Order } from '@/types';

const styles: Record<Order['status'], string> = {
  pending: 'bg-amber-50 text-amber-800 ring-amber-200',
  confirmed: 'bg-blue-50 text-blue-800 ring-blue-200',
  shipped: 'bg-violet-50 text-violet-800 ring-violet-200',
  delivered: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  completed: 'bg-green-50 text-green-800 ring-green-200',
  cancelled: 'bg-gray-100 text-gray-700 ring-gray-200',
  failed: 'bg-red-50 text-red-800 ring-red-200',
};

export function OrderStatusBadge({ status }: { status: Order['status'] }) {
  return (
    <span
      className={`w-fit rounded-full px-3 py-1.5 text-sm font-semibold capitalize ring-1 ring-inset transition-colors duration-300 ${styles[status]}`}
    >
      {status}
    </span>
  );
}
