import type { Order } from '@/types';
import { API_URL } from './api';

export interface OrderStatusUpdate {
  orderId: string;
  status: Order['status'];
}

export function subscribeToOrderStatus(
  onUpdate: (update: OrderStatusUpdate) => void,
  onConnectionChange?: (connected: boolean) => void,
): () => void {
  const source = new EventSource(`${API_URL}/orders/events`, { withCredentials: true });
  const handleUpdate = (event: Event) => {
    try {
      onUpdate(JSON.parse((event as MessageEvent<string>).data) as OrderStatusUpdate);
    } catch {
      return;
    }
  };

  source.addEventListener('order-status', handleUpdate);
  source.onopen = () => onConnectionChange?.(true);
  source.onerror = () => onConnectionChange?.(false);

  return () => {
    source.removeEventListener('order-status', handleUpdate);
    source.close();
  };
}
