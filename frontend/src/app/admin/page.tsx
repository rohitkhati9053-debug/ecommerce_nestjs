'use client';

import { useEffect, useState } from 'react';
import { AdminDashboard } from '@/components/admin-dashboard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader } from '@/components/ui/loader';
import { Toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import type { AdminAnalytics, Category, Order, Product, ProductPage } from '@/types';

type Tab = 'dashboard' | 'products' | 'orders';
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
    return () => window.clearTimeout(timer);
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
    document.getElementById('product-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  if (loading) return <Loader label="Loading admin dashboard…" />;

  return (
    <div className="mx-auto max-w-[90rem] px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-primary">Administration</p>
          <h1 className="mt-2 text-3xl font-bold">Store dashboard</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" loading={importing} onClick={() => void importProducts()}>
            Import products
          </Button>
          <Button variant="outline" loading={refreshing} onClick={refresh}>
            Refresh
          </Button>
          <div className="flex rounded-md border p-1">
            <button
              onClick={() => setTab('dashboard')}
              className={`rounded px-4 py-2 text-sm font-semibold ${tab === 'dashboard' ? 'bg-ink text-white' : ''}`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setTab('products')}
              className={`rounded px-4 py-2 text-sm font-semibold ${tab === 'products' ? 'bg-ink text-white' : ''}`}
            >
              Products
            </button>
            <button
              onClick={() => void openOrders()}
              className={`rounded px-4 py-2 text-sm font-semibold ${tab === 'orders' ? 'bg-ink text-white' : ''}`}
            >
              Orders
            </button>
          </div>
        </div>
      </div>

      {tab === 'dashboard' ? (
        analytics ? (
          <AdminDashboard analytics={analytics} />
        ) : (
          <div className="mt-10 rounded-md border py-16 text-center">
            <h2 className="text-xl font-semibold">Analytics unavailable</h2>
            <p className="mt-2 text-muted">Refresh the dashboard to try again.</p>
          </div>
        )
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
                    <td className="py-4">{product.stock}</td>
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
  );
}
