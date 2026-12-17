'use client';
import { useEffect } from 'react';
import { X } from 'lucide-react';

export function Toast({
  message,
  type = 'success',
  onClose,
}: {
  message: string;
  type?: 'success' | 'error';
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3500);
    return () => clearTimeout(timer);
  }, [onClose]);
  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-md border bg-white px-4 py-3 shadow-lg ${type === 'error' ? 'border-red-200 text-red-700' : 'border-green-200 text-green-700'}`}
    >
      <span className="text-sm font-medium">{message}</span>
      <button aria-label="Dismiss" onClick={onClose}>
        <X size={18} />
      </button>
    </div>
  );
}
