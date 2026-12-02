import { forwardRef, InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-base text-ink outline-none placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-blue-100',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
