'use client';
import { create } from 'zustand';
import type { User } from '@/types';

interface StoreState {
  user: User | null;
  cartCount: number;
  setUser: (user: User | null) => void;
  setCartCount: (count: number) => void;
}

export const useStore = create<StoreState>((set) => ({
  user: null,
  cartCount: 0,
  setUser: (user) => set({ user }),
  setCartCount: (cartCount) => set({ cartCount }),
}));
