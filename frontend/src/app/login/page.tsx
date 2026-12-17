'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { mergeGuestCart } from '@/lib/guest-cart';
import { useStore } from '@/store/use-store';
import type { User } from '@/types';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});
type Values = z.infer<typeof schema>;
export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState<'success' | 'error'>('error');
  const setUser = useStore((state) => state.setUser);
  const setCartCount = useStore((state) => state.setCartCount);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: searchParams.get('email') ?? '', password: '' },
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('registered') === '1') {
      const timer = window.setTimeout(() => {
        setNoticeType('success');
        setNotice('Account created successfully. Enter your password to log in.');
      }, 0);
      return () => window.clearTimeout(timer);
    }
    const reason = params.get('reason');
    if (reason !== 'login-required' && reason !== 'checkout-required') return;
    const timer = window.setTimeout(
      () => {
        setNoticeType('error');
        setNotice(
          reason === 'checkout-required'
            ? 'Please log in or create an account first. Your cart is saved and you can continue checkout after signing in.'
            : 'Please log in first to continue.',
        );
      },
      0,
    );
    return () => window.clearTimeout(timer);
  }, []);

  const submit = async (values: Values) => {
    setError('');
    try {
      const result = await api<{ user: User }>(
        '/auth/login',
        { method: 'POST', body: JSON.stringify(values) },
        false,
      );
      setUser(result.user);
      const merged = await mergeGuestCart();
      setCartCount(merged.cart.itemCount);
      const next = searchParams.get('next');
      const safeNext = next?.startsWith('/') && !next.startsWith('//') ? next : null;
      router.push(
        merged.skipped.length
          ? '/cart?merge=partial'
          : safeNext || (result.user.role === 'admin' ? '/admin' : '/products'),
      );
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not log in');
    }
  };
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-md border border-gray-200 p-6 sm:p-8">
        <h1 className="text-2xl font-bold">Welcome back</h1>
        <p className="mt-2 text-sm text-muted">Log in to manage your cart and orders.</p>
        <form onSubmit={handleSubmit(submit)} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold" htmlFor="email">
              Email
            </label>
            <Input id="email" type="email" autoComplete="email" {...register('email')} />
            {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>}
          </div>
          <div>
            <div className="mb-2 flex justify-between">
              <label className="text-sm font-semibold" htmlFor="password">
                Password
              </label>
              <span className="text-sm text-muted">Reset via administrator</span>
            </div>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
            />
            {errors.password && (
              <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
            )}
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button loading={isSubmitting} className="w-full">
            Log in
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted">
          New here?{' '}
          <Link
            href={`/signup${searchParams.size ? `?${searchParams.toString()}` : ''}`}
            className="font-semibold text-primary"
          >
            Create an account
          </Link>
        </p>
      </div>
      {notice ? <Toast message={notice} type={noticeType} onClose={() => setNotice('')} /> : null}
    </div>
  );
}
