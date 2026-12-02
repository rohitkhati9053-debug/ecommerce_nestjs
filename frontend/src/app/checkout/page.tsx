'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { useStore } from '@/store/use-store';
import type { Order, SavedAddress, User } from '@/types';

const schema = z.object({
  fullName: z.string().min(2),
  addressLine1: z.string().min(5),
  addressLine2: z.string(),
  city: z.string().min(2),
  state: z.string().min(2),
  postalCode: z.string().min(3),
  country: z.string().min(2),
  phone: z.string().min(7),
});
type Values = z.infer<typeof schema>;
export default function CheckoutPage() {
  const router = useRouter();
  const setCount = useStore((state) => state.setCartCount);
  const [error, setError] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { addressLine2: '', country: 'India' },
  });
  useEffect(() => {
    const timer = window.setTimeout(() => {
      api<User>('/account')
        .then((account) => setSavedAddresses(account.addresses ?? []))
        .catch(() => undefined);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const selectSavedAddress = (address: SavedAddress) => {
    (Object.keys(schema.shape) as Array<keyof Values>).forEach((field) => {
      setValue(field, address[field] ?? '', { shouldValidate: true });
    });
  };
  const submit = async (values: Values) => {
    setError('');
    try {
      const order = await api<Order>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          shippingAddress: values,
          paymentMethod: 'COD',
          ...(couponCode.trim() ? { couponCode: couponCode.trim().toUpperCase() } : {}),
        }),
      });
      setCount(0);
      router.push(`/orders/${order._id}?placed=1`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not place order');
    }
  };
  const fields: Array<{ name: keyof Values; label: string; placeholder?: string }> = [
    { name: 'fullName', label: 'Full name' },
    { name: 'addressLine1', label: 'Address line 1' },
    { name: 'addressLine2', label: 'Address line 2 (optional)' },
    { name: 'city', label: 'City' },
    { name: 'state', label: 'State' },
    { name: 'postalCode', label: 'Postal code' },
    { name: 'country', label: 'Country' },
    { name: 'phone', label: 'Phone' },
  ];
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold">Checkout</h1>
      <p className="mt-3 text-muted">Enter the address where your order should be delivered.</p>
      <form
        onSubmit={handleSubmit(submit)}
        className="mt-10 rounded-md border border-gray-200 p-6 sm:p-8"
      >
        <h2 className="text-lg font-semibold">Shipping address</h2>
        {savedAddresses.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {savedAddresses.map((address) => (
              <button
                key={address._id}
                type="button"
                onClick={() => selectSavedAddress(address)}
                className="rounded-full border border-gray-300 px-3 py-1.5 text-sm font-semibold hover:border-primary hover:text-primary"
              >
                Use {address.label}{address.isDefault ? ' (Default)' : ''}
              </button>
            ))}
          </div>
        )}
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {fields.map((field, index) => (
            <div key={field.name} className={index < 3 ? 'sm:col-span-2' : ''}>
              <label htmlFor={field.name} className="mb-2 block text-sm font-semibold">
                {field.label}
              </label>
              <Input id={field.name} {...register(field.name)} />
              {errors[field.name] && (
                <p className="mt-1 text-sm text-red-600">This field is required</p>
              )}
            </div>
          ))}
        </div>
        <div className="mt-8 border-t pt-6">
          <label htmlFor="coupon-code" className="text-sm font-semibold">Coupon code</label>
          <div className="mt-3 flex gap-3">
            <Input
              id="coupon-code"
              value={couponCode}
              onChange={(event) => setCouponCode(event.target.value.toUpperCase())}
              placeholder="e.g. WELCOME10"
              maxLength={20}
            />
          </div>
          <p className="mt-2 text-xs text-muted">Eligible coupons are validated when you place the order.</p>
        </div>
        <div className="mt-8 border-t pt-6">
          <p className="text-sm font-semibold">Payment method</p>
          <label className="mt-3 flex items-center gap-3 rounded-md border border-primary bg-blue-50 p-4">
            <input type="radio" defaultChecked readOnly />{' '}
            <span>
              <span className="block font-semibold">Cash on delivery</span>
              <span className="text-sm text-muted">Pay when your order arrives.</span>
            </span>
          </label>
        </div>
        {error && <p className="mt-5 text-sm text-red-600">{error}</p>}
        <Button loading={isSubmitting} className="mt-7 w-full">
          Place order
        </Button>
      </form>
    </div>
  );
}
