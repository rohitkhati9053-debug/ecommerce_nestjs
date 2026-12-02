'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { useStore } from '@/store/use-store';
import type { User } from '@/types';  

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});
type Values = z.infer<typeof schema>;
export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const setUser = useStore((state) => state.setUser);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const submit = async (values: Values) => {
    setError('');
    try {
      const result = await api<{ user: User }>(
        '/auth/login',
        { method: 'POST', body: JSON.stringify(values) },
        false,
      );
      setUser(result.user);
      const next = new URLSearchParams(window.location.search).get('next');
      router.push(next || (result.user.role === 'admin' ? '/admin' : '/products'));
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
          <Link href="/signup" className="font-semibold text-primary">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
