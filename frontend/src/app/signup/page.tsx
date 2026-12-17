'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';

const schema = z.object({
  name: z.string().min(2, 'Enter your name'),
  email: z.string().email('Enter a valid email'),
  password: z
    .string()
    .min(8, 'Use at least 8 characters')
    .regex(/[A-Z]/, 'Add an uppercase letter')
    .regex(/[a-z]/, 'Add a lowercase letter')
    .regex(/\d/, 'Add a number'),
});
type Values = z.infer<typeof schema>;
export default function SignupPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });
  const submit = async (values: Values) => {
    setError('');
    try {
      await api(
        '/auth/signup',
        { method: 'POST', body: JSON.stringify(values) },
        false,
      );
      const loginParams = new URLSearchParams({
        registered: '1',
        email: values.email.trim().toLowerCase(),
      });
      const next = searchParams.get('next');
      const reason = searchParams.get('reason');
      if (next?.startsWith('/') && !next.startsWith('//')) loginParams.set('next', next);
      if (reason === 'login-required' || reason === 'checkout-required')
        loginParams.set('reason', reason);
      router.replace(`/login?${loginParams.toString()}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create account');
    }
  };
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-md border border-gray-200 p-6 sm:p-8">
        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="mt-2 text-sm text-muted">Save your cart and track every order.</p>
        <form onSubmit={handleSubmit(submit)} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold" htmlFor="name">
              Name
            </label>
            <Input id="name" autoComplete="name" {...register('name')} />
            {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold" htmlFor="email">
              Email
            </label>
            <Input id="email" type="email" autoComplete="email" {...register('email')} />
            {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>}
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold" htmlFor="password">
              Password
            </label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              {...register('password')}
            />
            {errors.password && (
              <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
            )}
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button loading={isSubmitting} className="w-full">
            Create account
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link
            href={`/login${searchParams.size ? `?${searchParams.toString()}` : ''}`}
            className="font-semibold text-primary"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
