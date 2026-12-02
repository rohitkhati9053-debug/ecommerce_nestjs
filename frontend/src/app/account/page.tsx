'use client';

import {
  Bell,
  ChevronRight,
  CircleHelp,
  Gift,
  LoaderCircle,
  LogOut,
  MapPin,
  Package,
  RotateCcw,
  Settings,
  ShieldCheck,
  TicketPercent,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader } from '@/components/ui/loader';
import { Toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { useStore } from '@/store/use-store';
import type { AccountPreferences, SavedAddress, User } from '@/types';

type Section = 'home' | 'profile' | 'addresses' | 'coupons' | 'refunds' | 'help' | 'settings';
type Refund = {
  _id: string;
  total: number;
  status: 'cancelled' | 'failed';
  createdAt: string;
  items: Array<{ name: string; quantity: number }>;
};
type AddressForm = Omit<SavedAddress, '_id'>;

const emptyAddress: AddressForm = {
  label: 'Home',
  fullName: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  phone: '',
  isDefault: false,
};

function AccountRow({
  icon: Icon,
  title,
  subtitle,
  onClick,
}: {
  icon: typeof UserRound;
  title: string;
  subtitle?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-4 border-b border-gray-200 px-5 py-4 text-left last:border-0 hover:bg-gray-50"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100">
        <Icon size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {subtitle && <span className="mt-0.5 block truncate text-sm text-muted">{subtitle}</span>}
      </span>
      <ChevronRight size={18} className="text-muted" />
    </button>
  );
}

export default function AccountPage() {
  const router = useRouter();
  const setStoreUser = useStore((state) => state.setUser);
  const setCartCount = useStore((state) => state.setCartCount);
  const [section, setSection] = useState<Section>('home');
  const [user, setUser] = useState<User | null>(null);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [profile, setProfile] = useState({ name: '', email: '' });
  const [addressForm, setAddressForm] = useState<AddressForm>(emptyAddress);
  const [editingAddress, setEditingAddress] = useState<string | null>(null);
  const [password, setPassword] = useState('');

  const load = useCallback(async () => {
    try {
      const [account, refundData] = await Promise.all([
        api<User>('/account'),
        api<Refund[]>('/account/refunds'),
      ]);
      setUser(account);
      setProfile({ name: account.name ?? '', email: account.email });
      setRefunds(refundData);
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Could not load account', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const updated = await api<User>('/account/profile', {
        method: 'PATCH',
        body: JSON.stringify(profile),
      });
      setUser(updated);
      setStoreUser(updated);
      setMessage({ text: 'Personal information updated', type: 'success' });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Could not update profile', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const saveAddress = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const updated = await api<User>(
        editingAddress ? `/account/addresses/${editingAddress}` : '/account/addresses',
        { method: editingAddress ? 'PATCH' : 'POST', body: JSON.stringify(addressForm) },
      );
      setUser(updated);
      setAddressForm(emptyAddress);
      setEditingAddress(null);
      setMessage({ text: editingAddress ? 'Address updated' : 'Address saved', type: 'success' });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Could not save address', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const editAddress = (address: SavedAddress) => {
    const { _id, ...values } = address;
    setEditingAddress(_id);
    setAddressForm(values);
  };

  const removeAddress = async (id: string) => {
    if (!window.confirm('Remove this saved address?')) return;
    try {
      setUser(await api<User>(`/account/addresses/${id}`, { method: 'DELETE' }));
      setMessage({ text: 'Address removed', type: 'success' });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Could not remove address', type: 'error' });
    }
  };

  const savePreferences = async (preferences: AccountPreferences) => {
    try {
      const updated = await api<User>('/account/preferences', {
        method: 'PATCH',
        body: JSON.stringify(preferences),
      });
      setUser(updated);
      setMessage({ text: 'Preferences saved', type: 'success' });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Could not save preferences', type: 'error' });
    }
  };

  const logout = async () => {
    await api('/auth/logout', { method: 'POST' }, false).catch(() => undefined);
    setStoreUser(null);
    setCartCount(0);
    router.push('/');
    router.refresh();
  };

  const deleteAccount = async () => {
    if (!password || !window.confirm('Permanently delete your account? This cannot be undone.')) return;
    setSaving(true);
    try {
      await api('/account', { method: 'DELETE', body: JSON.stringify({ password }) });
      setStoreUser(null);
      setCartCount(0);
      router.replace('/');
      router.refresh();
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Could not delete account', type: 'error' });
      setSaving(false);
    }
  };

  if (loading) return <Loader label="Loading your account…" />;
  if (!user) return <div className="mx-auto max-w-3xl px-4 py-16 text-center">Account unavailable.</div>;

  const preferences = user.preferences ?? { orderUpdates: true, marketingEmails: false };
  const firstName = (user.name ?? user.email).split(' ')[0];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-2xl bg-ink text-white">
        <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
          <div>
            <p className="text-sm text-gray-300">Welcome back</p>
            <h1 className="mt-1 text-3xl font-bold">{firstName}</h1>
            <p className="mt-2 text-sm text-gray-300">{user.email}</p>
          </div>
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-2xl font-bold text-ink">
            {firstName.charAt(0).toUpperCase()}
          </div>
        </div>
      </div>

      {section !== 'home' && (
        <button onClick={() => setSection('home')} className="mt-6 text-sm font-semibold text-primary">
          ← Back to account
        </button>
      )}

      {section === 'home' && (
        <div className="mt-8 space-y-7">
          <section>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Account</p>
            <div className="overflow-hidden rounded-xl border border-gray-200">
              <AccountRow icon={UserRound} title="Personal information" subtitle="Name and email" onClick={() => setSection('profile')} />
              <AccountRow icon={MapPin} title="Saved addresses" subtitle={`${user.addresses?.length ?? 0} saved`} onClick={() => setSection('addresses')} />
            </div>
          </section>
          <section>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Shopping</p>
            <div className="overflow-hidden rounded-xl border border-gray-200">
              <AccountRow icon={Package} title="Orders" subtitle="Track and view order history" onClick={() => router.push('/orders')} />
              <AccountRow icon={RotateCcw} title="Refunds" subtitle="Cancelled and failed orders" onClick={() => setSection('refunds')} />
              <AccountRow icon={TicketPercent} title="Coupons" subtitle="Your available offers" onClick={() => setSection('coupons')} />
              <AccountRow icon={Gift} title="Wishlist" subtitle="Products saved for later" onClick={() => router.push('/wishlist')} />
            </div>
          </section>
          <section>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Support</p>
            <div className="overflow-hidden rounded-xl border border-gray-200">
              <AccountRow icon={CircleHelp} title="Help centre" subtitle="Orders, delivery and returns" onClick={() => setSection('help')} />
              <AccountRow icon={Settings} title="Settings" subtitle="Notifications and account security" onClick={() => setSection('settings')} />
            </div>
          </section>
          <button onClick={() => void logout()} className="inline-flex items-center gap-2 text-sm font-semibold text-red-600">
            <LogOut size={17} /> Log out
          </button>
        </div>
      )}

      {section === 'profile' && (
        <form onSubmit={saveProfile} className="mt-6 max-w-xl rounded-xl border border-gray-200 p-6">
          <h2 className="text-xl font-semibold">Personal information</h2>
          <label className="mt-6 block text-sm font-semibold">Full name</label>
          <Input className="mt-2" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} required minLength={2} />
          <label className="mt-5 block text-sm font-semibold">Email address</label>
          <Input className="mt-2" type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} required />
          <Button className="mt-6" loading={saving}>Save changes</Button>
        </form>
      )}

      {section === 'addresses' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <div className="space-y-3">
            <h2 className="text-xl font-semibold">Saved addresses</h2>
            {(user.addresses ?? []).length === 0 && <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted">No saved addresses yet.</p>}
            {(user.addresses ?? []).map((address) => (
              <div key={address._id} className="rounded-xl border border-gray-200 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div><span className="font-semibold">{address.label}</span>{address.isDefault && <span className="ml-2 rounded bg-blue-50 px-2 py-1 text-xs font-semibold text-primary">Default</span>}</div>
                  <div className="flex gap-3 text-sm"><button onClick={() => editAddress(address)} className="font-semibold text-primary">Edit</button><button onClick={() => void removeAddress(address._id)} className="font-semibold text-red-600">Remove</button></div>
                </div>
                <p className="mt-3 text-sm leading-6 text-muted">{address.fullName}<br />{address.addressLine1}{address.addressLine2 ? `, ${address.addressLine2}` : ''}<br />{address.city}, {address.state} {address.postalCode}<br />{address.phone}</p>
              </div>
            ))}
          </div>
          <form onSubmit={saveAddress} className="h-fit rounded-xl border border-gray-200 p-6">
            <h3 className="font-semibold">{editingAddress ? 'Edit address' : 'Add a new address'}</h3>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {(['label', 'fullName', 'addressLine1', 'addressLine2', 'city', 'state', 'postalCode', 'country', 'phone'] as const).map((field) => (
                <label key={field} className={['addressLine1', 'addressLine2'].includes(field) ? 'sm:col-span-2' : ''}>
                  <span className="mb-2 block text-sm font-semibold">{field.replace(/([A-Z])/g, ' $1').replace(/^./, (value) => value.toUpperCase())}</span>
                  <Input value={addressForm[field]} onChange={(event) => setAddressForm({ ...addressForm, [field]: event.target.value })} required={field !== 'addressLine2'} />
                </label>
              ))}
              <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={addressForm.isDefault} onChange={(event) => setAddressForm({ ...addressForm, isDefault: event.target.checked })} /> Make this my default address</label>
            </div>
            <div className="mt-6 flex gap-3"><Button loading={saving}>{editingAddress ? 'Update address' : 'Save address'}</Button>{editingAddress && <Button type="button" variant="outline" onClick={() => { setEditingAddress(null); setAddressForm(emptyAddress); }}>Cancel</Button>}</div>
          </form>
        </div>
      )}

      {section === 'coupons' && (
        <div className="mt-6 max-w-2xl">
          <h2 className="text-xl font-semibold">Coupons & offers</h2>
          <div className="mt-5 rounded-xl border border-dashed border-primary bg-blue-50 p-6">
            <p className="text-sm font-semibold text-primary">WELCOME OFFER</p>
            <p className="mt-2 text-2xl font-bold">WELCOME10</p>
            <p className="mt-2 text-sm text-muted">10% off once on orders above ₹500, up to ₹1,000. Enter this code during checkout.</p>
            <button onClick={() => void navigator.clipboard.writeText('WELCOME10').then(() => setMessage({ text: 'Coupon copied', type: 'success' }))} className="mt-4 font-semibold text-primary">Copy code</button>
          </div>
        </div>
      )}

      {section === 'refunds' && (
        <div className="mt-6 max-w-3xl">
          <h2 className="text-xl font-semibold">Refunds</h2>
          <p className="mt-2 text-sm text-muted">Cash-on-delivery cancellations and failed orders appear here.</p>
          {refunds.length === 0 ? <p className="mt-6 rounded-xl border border-dashed p-10 text-center text-muted">No refund activity.</p> : <div className="mt-5 space-y-3">{refunds.map((refund) => <div key={refund._id} className="rounded-xl border p-5"><div className="flex justify-between gap-4"><div><p className="font-semibold">{refund.items.map((item) => item.name).join(', ')}</p><p className="mt-1 text-sm capitalize text-muted">{refund.status} · {new Date(refund.createdAt).toLocaleDateString('en-IN')}</p></div><p className="font-semibold">{formatCurrency(refund.total)}</p></div></div>)}</div>}
        </div>
      )}

      {section === 'help' && (
        <div className="mt-6 max-w-3xl">
          <h2 className="text-xl font-semibold">Help centre</h2>
          <div className="mt-5 divide-y rounded-xl border">{[
            ['Where is my order?', 'Open Orders to see the latest confirmed, shipped or delivered status.'],
            ['How do I change my delivery address?', 'Saved addresses can be edited here. A placed order keeps the address used at checkout.'],
            ['How do refunds work?', 'COD orders do not charge you before delivery. Cancelled or failed orders are listed under Refunds.'],
            ['Need more help?', 'Email support@plainshop.local with your order ID.'],
          ].map(([question, answer]) => <details key={question} className="p-5"><summary className="cursor-pointer font-semibold">{question}</summary><p className="mt-3 text-sm leading-6 text-muted">{answer}</p></details>)}</div>
        </div>
      )}

      {section === 'settings' && (
        <div className="mt-6 max-w-3xl space-y-6">
          <section className="rounded-xl border p-6">
            <div className="flex items-center gap-3"><Bell size={20} /><h2 className="text-lg font-semibold">Notifications</h2></div>
            <label className="mt-6 flex items-center justify-between gap-4"><span><span className="block font-medium">Order updates</span><span className="text-sm text-muted">Important delivery and status messages</span></span><input type="checkbox" checked={preferences.orderUpdates} onChange={(event) => void savePreferences({ ...preferences, orderUpdates: event.target.checked })} /></label>
            <label className="mt-5 flex items-center justify-between gap-4"><span><span className="block font-medium">Offers and news</span><span className="text-sm text-muted">Occasional PlainShop promotions</span></span><input type="checkbox" checked={preferences.marketingEmails} onChange={(event) => void savePreferences({ ...preferences, marketingEmails: event.target.checked })} /></label>
          </section>
          <section className="rounded-xl border border-red-200 p-6">
            <div className="flex items-center gap-3 text-red-700"><ShieldCheck size={20} /><h2 className="text-lg font-semibold">Delete account</h2></div>
            <p className="mt-3 text-sm leading-6 text-muted">Permanently removes your profile, saved addresses and cart. Past orders are retained for store records with personal delivery details anonymised.</p>
            <label className="mt-5 block text-sm font-semibold">Confirm with your password</label>
            <Input className="mt-2 max-w-sm" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Current password" />
            <button disabled={!password || saving} onClick={() => void deleteAccount()} className="mt-4 inline-flex items-center gap-2 font-semibold text-red-600 disabled:opacity-40">{saving ? <LoaderCircle size={17} className="animate-spin" /> : <Trash2 size={17} />} Delete my account</button>
          </section>
        </div>
      )}

      {message && <Toast message={message.text} type={message.type} onClose={() => setMessage(null)} />}
    </div>
  );
}
