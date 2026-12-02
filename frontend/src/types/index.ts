export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
}
export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  category: Category;
  images: string[];
  stock: number;
  rating: number;
  isActive: boolean;
  source?: string;
  externalId?: string;
  createdAt: string;
}
export interface ProductPage {
  data: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
export interface User {
  userId?: string;
  _id?: string;
  name?: string;
  email: string;
  role: 'user' | 'admin';
  addresses?: SavedAddress[];
  preferences?: AccountPreferences;
}
export interface SavedAddress extends ShippingAddress {
  _id: string;
  label: string;
  isDefault: boolean;
}
export interface AccountPreferences {
  orderUpdates: boolean;
  marketingEmails: boolean;
}
export interface CartProduct {
  _id: string;
  name: string;
  slug: string;
  images: string[];
  stock: number;
  price: number;
  isActive: boolean;
}
export interface CartItem {
  product: CartProduct;
  quantity: number;
  priceAtAdd: number;
}
export interface Cart {
  _id: string;
  items: CartItem[];
  subtotal: number;
  itemCount: number;
}
export interface ShippingAddress {
  fullName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
}
export interface OrderItem {
  product: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
}
export interface Order {
  _id: string;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  paymentMethod: 'COD';
  total: number;
  subtotal?: number;
  discount?: number;
  couponCode?: string;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'completed' | 'cancelled' | 'failed';
  createdAt: string;
  user?: { name: string; email: string };
}
export interface AdminAnalytics {
  generatedAt: string;
  overview: {
    totalUsers: number;
    orderingUsers: number;
    activeUsers: number;
    totalOrders: number;
    grossSales: number;
    revenue: number;
    pendingOrders: number;
    unitsSold: number;
    lowStockProducts: number;
    averageOrderValue: number;
  };
  salesByDay: Array<{ date: string; orders: number; sales: number }>;
  statusBreakdown: Array<{ status: Order['status']; count: number; value: number }>;
  topProducts: Array<{
    productId: string;
    name: string;
    quantity: number;
    sales: number;
  }>;
}
