'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Boxes, PackageX, Plus } from 'lucide-react';
import { AdminDashboard } from '@/components/admin-dashboard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader } from '@/components/ui/loader';
import { Toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import type { AdminAnalytics, Category, Order, Product, ProductPage } from '@/types';

type Tab = 'dashboard' | 'inventory' | 'products' | 'orders';
type ProductForm = {
  name: string;
  description: string;
  price: string;
  category: string;
  image: string;
  stock: string;
};
const emptyForm: ProductForm = {
  name: '',
  description: '',
  price: '',
  category: '',
  image: '',
  stock: '',
};
const statusTransitions: Record<Order['status'], Order['status'][]> = {
  pending: ['confirmed', 'cancelled', 'failed'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['completed'],
  completed: [],
  cancelled: [],
  failed: [],
};

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [restockingId, setRestockingId] = useState<string | null>(null);
  const [restockAmounts, setRestockAmounts] = useState<Record<string, string>>({});
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const load = async () => {
    try {
      const [productPage, categoryData, orderData, analyticsData] = await Promise.all([
        api<ProductPage>('/products?limit=250'),
        api<Category[]>('/categories'),
        api<Order[]>('/orders/admin/all'),
        api<AdminAnalytics>('/orders/admin/analytics'),
      ]);
      setProducts(productPage.data);
      setCategories(categoryData);
      setOrders(orderData);
      setAnalytics(analyticsData);
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : 'Could not load admin data',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    const inventoryTimer = window.setInterval(() => {
      void load();
    }, 30_000);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(inventoryTimer);
    };
  }, []);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const openOrders = async () => {
    setTab('orders');
    await refresh();
  };

  const importProducts = async () => {
    setImporting(true);
    try {
      const result = await api<{ imported: number; skipped: number; total: number }>(
        '/products/import/dummyjson',
        { method: 'POST' },
      );
      setMessage({
        text:
          result.imported > 0
            ? `Imported ${result.imported} products from DummyJSON`
            : `All ${result.total} DummyJSON products are already in inventory`,
        type: 'success',
      });
      await load();
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : 'Could not import products',
        type: 'error',
      });
    } finally {
      setImporting(false);
    }
  };

  const resetForm = () => {
    setEditingProductId(null);
    setForm(emptyForm);
  };

  const startEdit = (product: Product) => {
    setEditingProductId(product._id);
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      category: product.category._id,
      image: product.images[0] ?? '',
      stock: String(product.stock),
    });
    setTab('products');
    window.setTimeout(
      () =>
        document
          .getElementById('product-form')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      0,
    );
  };

  const submitProduct = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      category: form.category,
      images: [form.image.trim()],
      stock: Number(form.stock),
    };
    try {
      if (editingProductId) {
        await api(`/products/${editingProductId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setMessage({ text: 'Product updated', type: 'success' });
      } else {
        await api('/products', { method: 'POST', body: JSON.stringify(payload) });
        setMessage({ text: 'Product created', type: 'success' });
      }
      resetForm();
      await load();
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : 'Could not save product',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const removeProduct = async (id: string) => {
    if (!window.confirm('Remove this product from the storefront?')) return;
    try {
      await api(`/products/${id}`, { method: 'DELETE' });
      if (editingProductId === id) resetForm();
      setMessage({ text: 'Product removed', type: 'success' });
      await load();
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : 'Could not remove product',
        type: 'error',
      });
    }
  };

  const updateStatus = async (id: string, status: Order['status']) => {
    try {
      await api(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setOrders((current) =>
        current.map((order) => (order._id === id ? { ...order, status } : order)),
      );
      setAnalytics(await api<AdminAnalytics>('/orders/admin/analytics'));
      setMessage({ text: 'Order status updated', type: 'success' });
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : 'Could not update order',
        type: 'error',
      });
    }
  };

  const inventoryProducts = products
    .filter((product) => product.isActive && product.stock <= 5)
    .sort((first, second) => first.stock - second.stock || first.name.localeCompare(second.name));
  const outOfStockCount = inventoryProducts.filter((product) => product.stock === 0).length;
  const lowStockCount = inventoryProducts.length - outOfStockCount;

  const restock = async (product: Product) => {
    const quantity = Number(restockAmounts[product._id] ?? 10);
    if (!Number.isInteger(quantity) || quantity < 1) {
      setMessage({ text: 'Enter a valid restock quantity', type: 'error' });
      return;
    }
    setRestockingId(product._id);
    try {
      await api(`/products/${product._id}/restock`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      });
      setRestockAmounts((current) => ({ ...current, [product._id]: '10' }));
      setMessage({ text: `${quantity} units added to ${product.name}`, type: 'success' });
      await load();
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : 'Could not restock product',
        type: 'error',
      });
    } finally {
      setRestockingId(null);
    }
  };

  if (loading) return <Loader label="Loading admin dashboard…" />;

  return (
    <div className="min-h-screen bg-slate-50/70 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="mx-auto max-w-[90rem]">
        <section className="relative isolate overflow-hidden rounded-2xl bg-blue-800 px-6 py-8 text-white shadow-xl sm:px-9 lg:px-12 lg:py-11">
          <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-blue-500/25 blur-3xl" />
          <div className="absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-blue-400/15 blur-3xl" />
          <div className="relative grid gap-9 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gray-200">
                PlainShop command centre
              </p>
              <h1 className="mt-4 max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                Sales Dashboard,
                <br />
                Of PlainShop
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-300">
                Track sales, act on orders and keep every product ready for customers from one
                focused workspace.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  loading={importing}
                  onClick={() => void importProducts()}
                  className="border-white/20 bg-white/10 text-white hover:bg-white/20"
                >
                  Import products
                </Button>
                <Button
                  variant="outline"
                  loading={refreshing}
                  onClick={refresh}
                  className="border-white/20 bg-white text-ink hover:bg-slate-100"
                >
                  Refresh data
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <article className="rounded-xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Products
                </p>
                <p className="mt-2 text-2xl font-bold sm:text-3xl">{products.length}</p>
                <p className="mt-1 text-xs text-slate-400">Active catalog</p>
              </article>
              <article className="rounded-xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Orders
                </p>
                <p className="mt-2 text-2xl font-bold sm:text-3xl">{orders.length}</p>
                <p className="mt-1 text-xs text-slate-400">All time</p>
              </article>
              <article className="rounded-xl border border-white/10 bg-white/10 p-4 backdrop-blur">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Attention
                </p>
                <p className="mt-2 text-2xl font-bold text-amber-300 sm:text-3xl">
                  {inventoryProducts.length}
                </p>
                <p className="mt-1 text-xs text-slate-400">Stock alerts</p>
              </article>
            </div>
          </div>
        </section>

        <div className="mt-5 overflow-x-auto rounded-xl border border-gray-200 bg-white p-1.5 shadow-sm">
          <div className="flex min-w-max gap-1">
            <button
              onClick={() => setTab('dashboard')}
              className={`rounded-lg px-5 py-3 text-sm font-semibold ${tab === 'dashboard' ? 'bg-ink text-white shadow-sm' : 'text-muted hover:bg-gray-100 hover:text-ink'}`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setTab('inventory')}
              className={`relative rounded-lg px-5 py-3 text-sm font-semibold ${tab === 'inventory' ? 'bg-ink text-white shadow-sm' : 'text-muted hover:bg-gray-100 hover:text-ink'}`}
            >
              Inventory
              {inventoryProducts.length > 0 && (
                <span className="ml-2 inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-xs text-white">
                  {inventoryProducts.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setTab('products')}
              className={`rounded-lg px-5 py-3 text-sm font-semibold ${tab === 'products' ? 'bg-ink text-white shadow-sm' : 'text-muted hover:bg-gray-100 hover:text-ink'}`}
            >
              Products
            </button>
            <button
              onClick={() => void openOrders()}
              className={`rounded-lg px-5 py-3 text-sm font-semibold ${tab === 'orders' ? 'bg-ink text-white shadow-sm' : 'text-muted hover:bg-gray-100 hover:text-ink'}`}
            >
              Orders
            </button>
          </div>
        </div>

        {inventoryProducts.length > 0 && (
          <button
            onClick={() => setTab('inventory')}
            className="mt-7 flex w-full items-center gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-left hover:border-amber-300"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
              <AlertTriangle size={21} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-amber-950">
                Inventory attention required
              </span>
              <span className="mt-0.5 block text-sm text-amber-800">
                {outOfStockCount} out of stock · {lowStockCount} running low. Add stock before
                customers can order unavailable items.
              </span>
            </span>
            <span className="hidden text-sm font-semibold text-amber-900 sm:block">
              Manage stock
            </span>
          </button>
        )}

        {tab === 'dashboard' ? (
          analytics ? (
            <AdminDashboard analytics={analytics} />
          ) : (
            <div className="mt-10 rounded-md border py-16 text-center">
              <h2 className="text-xl font-semibold">Analytics unavailable</h2>
              <p className="mt-2 text-muted">Refresh the dashboard to try again.</p>
            </div>
          )
        ) : tab === 'inventory' ? (
          <div className="mt-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold">Inventory alerts</h2>
                <p className="mt-2 text-sm text-muted">
                  Products with 5 or fewer units appear here automatically.
                </p>
              </div>
              <div className="flex gap-3 text-sm">
                <span className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-2 font-semibold text-red-700">
                  <PackageX size={16} /> {outOfStockCount} out
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-2 font-semibold text-amber-700">
                  <Boxes size={16} /> {lowStockCount} low
                </span>
              </div>
            </div>
            {inventoryProducts.length === 0 ? (
              <div className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50 py-14 text-center">
                <Boxes className="mx-auto text-emerald-700" size={36} />
                <h3 className="mt-4 text-lg font-semibold text-emerald-900">
                  Inventory looks healthy
                </h3>
                <p className="mt-2 text-sm text-emerald-800">
                  No active product is low or out of stock.
                </p>
              </div>
            ) : (
              <div className="mt-6 overflow-hidden rounded-xl border border-gray-200">
                {inventoryProducts.map((product) => (
                  <div
                    key={product._id}
                    className="grid gap-4 border-b border-gray-200 p-4 last:border-0 sm:grid-cols-[1fr_auto] sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <img
                        src={product.images[0]}
                        alt=""
                        className="h-16 w-16 rounded-lg bg-gray-100 object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{product.name}</p>
                        <p
                          className={`mt-1 text-sm font-semibold ${product.stock === 0 ? 'text-red-600' : 'text-amber-700'}`}
                        >
                          {product.stock === 0
                            ? 'Out of stock — customers cannot order'
                            : `Only ${product.stock} units remaining`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        aria-label={`Units to add for ${product.name}`}
                        type="number"
                        min="1"
                        step="1"
                        value={restockAmounts[product._id] ?? '10'}
                        onChange={(event) =>
                          setRestockAmounts((current) => ({
                            ...current,
                            [product._id]: event.target.value,
                          }))
                        }
                        className="w-24"
                      />
                      <Button
                        loading={restockingId === product._id}
                        onClick={() => void restock(product)}
                      >
                        <Plus size={16} /> Add stock
                      </Button>
                      <Button variant="outline" onClick={() => startEdit(product)}>
                        Edit
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : tab === 'products' ? (
          <div className="mt-10 grid gap-10 xl:grid-cols-[360px_1fr]">
            <form
              id="product-form"
              onSubmit={submitProduct}
              className="h-fit scroll-mt-24 rounded-md border p-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">
                  {editingProductId ? 'Edit product' : 'Add product'}
                </h2>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-sm font-semibold text-muted hover:text-ink"
                  >
                    Cancel edit
                  </button>
                )}
              </div>
              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="product-name" className="mb-2 block text-sm font-semibold">
                    Product name
                  </label>
                  <Input
                    id="product-name"
                    required
                    minLength={2}
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="product-description" className="mb-2 block text-sm font-semibold">
                    Description
                  </label>
                  <textarea
                    id="product-description"
                    required
                    minLength={10}
                    value={form.description}
                    onChange={(event) => setForm({ ...form, description: event.target.value })}
                    className="min-h-28 w-full rounded-md border border-gray-300 p-3 outline-none focus:border-primary focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="product-price" className="mb-2 block text-sm font-semibold">
                      Price
                    </label>
                    <Input
                      id="product-price"
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.price}
                      onChange={(event) => setForm({ ...form, price: event.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="product-stock" className="mb-2 block text-sm font-semibold">
                      Stock
                    </label>
                    <Input
                      id="product-stock"
                      required
                      type="number"
                      min="0"
                      step="1"
                      value={form.stock}
                      onChange={(event) => setForm({ ...form, stock: event.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="product-category" className="mb-2 block text-sm font-semibold">
                    Category
                  </label>
                  <select
                    id="product-category"
                    required
                    value={form.category}
                    onChange={(event) => setForm({ ...form, category: event.target.value })}
                    className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 pr-10"
                  >
                    <option value="">Select category</option>
                    {categories.map((category) => (
                      <option key={category._id} value={category._id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="product-image" className="mb-2 block text-sm font-semibold">
                    Image URL
                  </label>
                  <Input
                    id="product-image"
                    required
                    type="url"
                    value={form.image}
                    onChange={(event) => setForm({ ...form, image: event.target.value })}
                  />
                </div>
                <Button loading={saving} className="w-full">
                  {editingProductId ? 'Save changes' : 'Create product'}
                </Button>
              </div>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b text-muted">
                  <tr>
                    <th className="pb-3 font-medium">Product</th>
                    <th className="pb-3 font-medium">Category</th>
                    <th className="pb-3 font-medium">Price</th>
                    <th className="pb-3 font-medium">Stock</th>
                    <th className="pb-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {products.map((product) => (
                    <tr key={product._id}>
                      <td className="py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={product.images[0]}
                            alt=""
                            className="h-12 w-12 rounded object-cover"
                          />
                          <span className="font-semibold">{product.name}</span>
                        </div>
                      </td>
                      <td className="py-4 text-muted">{product.category.name}</td>
                      <td className="py-4 font-medium">{formatCurrency(product.price)}</td>
                      <td className="py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${product.stock === 0 ? 'bg-red-50 text-red-700' : product.stock <= 5 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}
                        >
                          {product.stock === 0 ? 'Out of stock' : `${product.stock} in stock`}
                        </span>
                      </td>
                      <td className="py-4">
                        <div className="flex gap-3">
                          <button
                            onClick={() => startEdit(product)}
                            className="font-semibold text-primary"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => void removeProduct(product._id)}
                            className="font-semibold text-red-600"
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="mt-10 overflow-x-auto">
            {orders.length === 0 ? (
              <div className="rounded-md border py-16 text-center">
                <h2 className="text-xl font-semibold">No orders found</h2>
                <p className="mt-2 text-muted">New customer orders will appear here.</p>
              </div>
            ) : (
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b text-muted">
                  <tr>
                    <th className="pb-3 font-medium">Order</th>
                    <th className="pb-3 font-medium">Customer</th>
                    <th className="pb-3 font-medium">Total</th>
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td className="py-5 font-semibold">#{order._id.slice(-8).toUpperCase()}</td>
                      <td className="py-5">
                        <span className="block font-medium">{order.user?.name ?? 'Customer'}</span>
                        <span className="text-muted">
                          {order.user?.email ?? 'Account unavailable'}
                        </span>
                      </td>
                      <td className="py-5 font-semibold">{formatCurrency(order.total)}</td>
                      <td className="py-5 text-muted">
                        {new Date(order.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-5">
                        <select
                          value={order.status}
                          disabled={statusTransitions[order.status].length === 0}
                          onChange={(event) =>
                            void updateStatus(order._id, event.target.value as Order['status'])
                          }
                          className="h-10 rounded-md border px-3 pr-9 disabled:bg-gray-100 disabled:text-muted"
                        >
                          <option value={order.status}>
                            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                          </option>
                          {statusTransitions[order.status].map((status) => (
                            <option key={status} value={status}>
                              Mark as {status}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
        {message && (
          <Toast message={message.text} type={message.type} onClose={() => setMessage(null)} />
        )}
      </div>
    </div>
  );
}
