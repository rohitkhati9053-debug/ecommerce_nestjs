'use client';

import { api } from '@/lib/api';
import type { Cart, CartItem, CartProduct } from '@/types';

const GUEST_CART_KEY = 'plainshop-guest-cart-v1';
export const GUEST_CART_EVENT = 'plainshop-guest-cart-change';

function readItems(): CartItem[] {
  if (typeof window === 'undefined') return [];

  try {
    const parsed = JSON.parse(localStorage.getItem(GUEST_CART_KEY) ?? '[]') as CartItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item?.product?._id &&
        typeof item.quantity === 'number' &&
        item.quantity > 0 &&
        typeof item.priceAtAdd === 'number',
    );
  } catch {
    return [];
  }
}

function writeItems(items: CartItem[]) {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(GUEST_CART_EVENT));
}

export function getGuestCart(): Cart {
  const items = readItems();
  return {
    _id: 'guest',
    items,
    subtotal:
      Math.round(items.reduce((sum, item) => sum + item.priceAtAdd * item.quantity, 0) * 100) / 100,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

export function addGuestCartItem(product: CartProduct, quantity: number): Cart {
  const items = readItems();
  const existing = items.find((item) => item.product._id === product._id);
  const nextQuantity = (existing?.quantity ?? 0) + quantity;
  if (nextQuantity > product.stock) {
    throw new Error(
      product.stock === 0
        ? `${product.name} is currently out of stock`
        : `Only ${product.stock} units of ${product.name} are available`,
    );
  }

  if (existing) {
    existing.quantity = nextQuantity;
    existing.priceAtAdd = product.price;
    existing.product = product;
  } else {
    items.push({ product, quantity, priceAtAdd: product.price });
  }
  writeItems(items);
  return getGuestCart();
}

export function updateGuestCartItem(productId: string, quantity: number): Cart {
  const items = readItems();
  const item = items.find((entry) => entry.product._id === productId);
  if (!item) throw new Error('Cart item not found');
  if (quantity < 1 || quantity > item.product.stock) {
    throw new Error(`Only ${item.product.stock} units of ${item.product.name} are available`);
  }
  item.quantity = quantity;
  writeItems(items);
  return getGuestCart();
}

export function removeGuestCartItem(productId: string): Cart {
  writeItems(readItems().filter((item) => item.product._id !== productId));
  return getGuestCart();
}

export async function mergeGuestCart(): Promise<{ cart: Cart; skipped: string[] }> {
  const guestItems = readItems();
  let cart = await api<Cart>('/cart', {}, false);
  const skipped: string[] = [];
  const remaining: CartItem[] = [];

  for (const item of guestItems) {
    try {
      cart = await api<Cart>(
        '/cart/items',
        {
          method: 'POST',
          body: JSON.stringify({ productId: item.product._id, quantity: item.quantity }),
        },
        false,
      );
    } catch {
      skipped.push(item.product.name);
      remaining.push(item);
    }
  }

  writeItems(remaining);
  return { cart, skipped };
}
