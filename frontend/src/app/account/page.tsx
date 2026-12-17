'use client';

import { ChevronRight, CircleHelp, Gift, LogOut, MapPin, Package, RotateCcw, Settings, TicketPercent, Trash2, UserRound } from 'lucide-react';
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
type Refund = { _id: string; total: number; status: string; createdAt: string; items: Array<{ name: string }> };
type AddressForm = Omit<SavedAddress, '_id'>;
const emptyAddress: AddressForm = { label: 'Home', fullName: '', addressLine1: '', addressLine2: '', city: '', state: '', postalCode: '', country: 'India', phone: '', isDefault: false };

function MenuRow({ icon: Icon, title, detail, onClick }: { icon: typeof UserRound; title: string; detail: string; onClick: () => void }) {
  return <button onClick={onClick} className="flex w-full items-center gap-4 border-b px-5 py-4 text-left last:border-0 hover:bg-gray-50"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100"><Icon size={19} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="block truncate text-sm text-muted">{detail}</span></span><ChevronRight size={18} className="text-muted" /></button>;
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
  const [profile, setProfile] = useState({ name: '', email: '' });
  const [address, setAddress] = useState<AddressForm>(emptyAddress);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const load = useCallback(async () => {
    try {
      const [account, refundData] = await Promise.all([api<User>('/account'), api<Refund[]>('/account/refunds')]);
      setUser(account);
      setProfile({ name: account.name ?? '', email: account.email });
      setRefunds(refundData);
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : 'Could not load account', type: 'error' });
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true);
    try { const updated = await api<User>('/account/profile', { method: 'PATCH', body: JSON.stringify(profile) }); setUser(updated); setStoreUser(updated); setMessage({ text: 'Profile updated', type: 'success' }); }
    catch (error) { setMessage({ text: error instanceof Error ? error.message : 'Could not update profile', type: 'error' }); }
    finally { setSaving(false); }
  };
  const saveAddress = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true);
    try { const updated = await api<User>(editingId ? `/account/addresses/${editingId}` : '/account/addresses', { method: editingId ? 'PATCH' : 'POST', body: JSON.stringify(address) }); setUser(updated); setAddress(emptyAddress); setEditingId(null); setMessage({ text: 'Address saved', type: 'success' }); }
    catch (error) { setMessage({ text: error instanceof Error ? error.message : 'Could not save address', type: 'error' }); }
    finally { setSaving(false); }
  };
  const removeAddress = async (id: string) => {
    if (!window.confirm('Remove this address?')) return;
    try { setUser(await api<User>(`/account/addresses/${id}`, { method: 'DELETE' })); setMessage({ text: 'Address removed', type: 'success' }); }
    catch (error) { setMessage({ text: error instanceof Error ? error.message : 'Could not remove address', type: 'error' }); }
  };
  const savePreferences = async (preferences: AccountPreferences) => {
    try { setUser(await api<User>('/account/preferences', { method: 'PATCH', body: JSON.stringify(preferences) })); setMessage({ text: 'Settings saved', type: 'success' }); }
    catch (error) { setMessage({ text: error instanceof Error ? error.message : 'Could not save settings', type: 'error' }); }
  };
  const logout = async () => { await api('/auth/logout', { method: 'POST' }, false).catch(() => undefined); setStoreUser(null); setCartCount(0); router.push('/'); router.refresh(); };
  const deleteAccount = async () => {
    if (!password || !window.confirm('Permanently delete your account?')) return;
    setSaving(true);
    try { await api('/account', { method: 'DELETE', body: JSON.stringify({ password }) }); setStoreUser(null); setCartCount(0); router.replace('/'); router.refresh(); }
    catch (error) { setMessage({ text: error instanceof Error ? error.message : 'Could not delete account', type: 'error' }); setSaving(false); }
  };
  if (loading) return <Loader label="Loading your account…" />;
  if (!user) return <p className="py-16 text-center">Account unavailable.</p>;
  const firstName = (user.name ?? user.email).split(' ')[0];
  const preferences = user.preferences ?? { orderUpdates: true, marketingEmails: false };
  const fields: Array<keyof Omit<AddressForm, 'isDefault'>> = ['label', 'fullName', 'addressLine1', 'addressLine2', 'city', 'state', 'postalCode', 'country', 'phone'];

  return <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
    <header className="flex items-center justify-between rounded-2xl bg-ink p-7 text-white"><div><p className="text-sm text-gray-300">Welcome back</p><h1 className="mt-1 text-3xl font-bold">{firstName}</h1><p className="mt-2 text-sm text-gray-300">{user.email}</p></div><span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-2xl font-bold text-ink">{firstName[0]?.toUpperCase()}</span></header>
    {section !== 'home' && <button onClick={() => setSection('home')} className="mt-6 text-sm font-semibold text-primary">← Back to account</button>}
    {section === 'home' && <div className="mt-8 space-y-7">
      <section><p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Account</p><div className="overflow-hidden rounded-xl border"><MenuRow icon={UserRound} title="Personal information" detail="Name and email" onClick={() => setSection('profile')} /><MenuRow icon={MapPin} title="Saved addresses" detail={`${user.addresses?.length ?? 0} saved`} onClick={() => setSection('addresses')} /></div></section>
      <section><p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Shopping</p><div className="overflow-hidden rounded-xl border"><MenuRow icon={Package} title="Orders" detail="Track and view history" onClick={() => router.push('/orders')} /><MenuRow icon={RotateCcw} title="Refunds" detail="Cancelled and failed orders" onClick={() => setSection('refunds')} /><MenuRow icon={TicketPercent} title="Coupons" detail="Available offers" onClick={() => setSection('coupons')} /><MenuRow icon={Gift} title="Wishlist" detail="Saved products" onClick={() => router.push('/wishlist')} /></div></section>
      <section><p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Support</p><div className="overflow-hidden rounded-xl border"><MenuRow icon={CircleHelp} title="Help centre" detail="Orders, delivery and returns" onClick={() => setSection('help')} /><MenuRow icon={Settings} title="Settings" detail="Notifications and account security" onClick={() => setSection('settings')} /></div></section>
      <button onClick={() => void logout()} className="inline-flex items-center gap-2 font-semibold text-red-600"><LogOut size={17} /> Log out</button>
    </div>}
    {section === 'profile' && <form onSubmit={saveProfile} className="mt-6 max-w-xl rounded-xl border p-6"><h2 className="text-xl font-semibold">Personal information</h2><label className="mt-5 block text-sm font-semibold">Full name</label><Input className="mt-2" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} required /><label className="mt-5 block text-sm font-semibold">Email</label><Input className="mt-2" type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} required /><Button className="mt-6" loading={saving}>Save changes</Button></form>}
    {section === 'addresses' && <div className="mt-6 grid gap-6 lg:grid-cols-2"><div><h2 className="text-xl font-semibold">Saved addresses</h2><div className="mt-4 space-y-3">{(user.addresses ?? []).length === 0 && <p className="rounded-xl border border-dashed p-8 text-center text-muted">No addresses saved.</p>}{(user.addresses ?? []).map((item) => <article key={item._id} className="rounded-xl border p-5"><div className="flex justify-between gap-3"><p className="font-semibold">{item.label}{item.isDefault && <span className="ml-2 text-xs text-primary">Default</span>}</p><div className="flex gap-3 text-sm"><button onClick={() => { const { _id, ...values } = item; setEditingId(_id); setAddress(values); }} className="font-semibold text-primary">Edit</button><button onClick={() => void removeAddress(item._id)} className="font-semibold text-red-600">Remove</button></div></div><p className="mt-3 text-sm leading-6 text-muted">{item.fullName}<br />{item.addressLine1}{item.addressLine2 ? `, ${item.addressLine2}` : ''}<br />{item.city}, {item.state} {item.postalCode}<br />{item.phone}</p></article>)}</div></div><form onSubmit={saveAddress} className="h-fit rounded-xl border p-6"><h3 className="font-semibold">{editingId ? 'Edit address' : 'Add address'}</h3><div className="mt-4 grid gap-4 sm:grid-cols-2">{fields.map((field) => <label key={field} className={field.startsWith('address') ? 'sm:col-span-2' : ''}><span className="mb-2 block text-sm font-semibold">{field.replace(/([A-Z])/g, ' $1')}</span><Input value={address[field]} onChange={(event) => setAddress({ ...address, [field]: event.target.value })} required={field !== 'addressLine2'} /></label>)}<label className="flex gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={address.isDefault} onChange={(event) => setAddress({ ...address, isDefault: event.target.checked })} /> Default address</label></div><Button className="mt-5" loading={saving}>Save address</Button></form></div>}
    {section === 'coupons' && <section className="mt-6 max-w-2xl"><h2 className="text-xl font-semibold">Coupons</h2><div className="mt-5 rounded-xl border border-dashed border-primary bg-blue-50 p-6"><p className="text-sm font-semibold text-primary">WELCOME OFFER</p><p className="mt-2 text-2xl font-bold">WELCOME10</p><p className="mt-2 text-sm text-muted">10% off once above ₹500, up to ₹1,000. Apply during checkout.</p></div></section>}
    {section === 'refunds' && <section className="mt-6 max-w-3xl"><h2 className="text-xl font-semibold">Refund activity</h2>{refunds.length === 0 ? <p className="mt-5 rounded-xl border border-dashed p-10 text-center text-muted">No refund activity.</p> : <div className="mt-5 space-y-3">{refunds.map((refund) => <article key={refund._id} className="flex justify-between rounded-xl border p-5"><div><p className="font-semibold">{refund.items.map((item) => item.name).join(', ')}</p><p className="mt-1 text-sm capitalize text-muted">{refund.status} · {new Date(refund.createdAt).toLocaleDateString('en-IN')}</p></div><p className="font-semibold">{formatCurrency(refund.total)}</p></article>)}</div>}</section>}
    {section === 'help' && <section className="mt-6 max-w-3xl"><h2 className="text-xl font-semibold">Help centre</h2><div className="mt-5 divide-y rounded-xl border">{[['Where is my order?', 'Open Orders to see its latest status.'], ['How do I change an address?', 'Edit saved addresses here; placed orders retain their checkout address.'], ['How do refunds work?', 'Cancelled and failed COD orders appear under Refunds.'], ['Need more help?', 'Contact support with your order ID.']].map(([q, a]) => <details key={q} className="p-5"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-3 text-sm text-muted">{a}</p></details>)}</div></section>}
    {section === 'settings' && <div className="mt-6 max-w-3xl space-y-6"><section className="rounded-xl border p-6"><h2 className="text-lg font-semibold">Notifications</h2><label className="mt-5 flex justify-between"><span>Order updates</span><input type="checkbox" checked={preferences.orderUpdates} onChange={(event) => void savePreferences({ ...preferences, orderUpdates: event.target.checked })} /></label><label className="mt-5 flex justify-between"><span>Offers and news</span><input type="checkbox" checked={preferences.marketingEmails} onChange={(event) => void savePreferences({ ...preferences, marketingEmails: event.target.checked })} /></label></section><section className="rounded-xl border border-red-200 p-6"><h2 className="text-lg font-semibold text-red-700">Delete account</h2><p className="mt-2 text-sm text-muted">Profile, addresses and cart are removed. Past order addresses are anonymised.</p><Input className="mt-4 max-w-sm" type="password" placeholder="Current password" value={password} onChange={(event) => setPassword(event.target.value)} /><button disabled={!password || saving} onClick={() => void deleteAccount()} className="mt-4 inline-flex items-center gap-2 font-semibold text-red-600 disabled:opacity-40"><Trash2 size={17} /> Delete my account</button></section></div>}
    {message && <Toast message={message.text} type={message.type} onClose={() => setMessage(null)} />}
  </div>;
}
