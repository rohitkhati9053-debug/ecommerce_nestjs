'use client';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Heart, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { GUEST_CART_EVENT, getGuestCart } from '@/lib/guest-cart';
import { useStore } from '@/store/use-store';
import type { Cart, User } from '@/types';

interface SessionSnapshot {
  user: User;
  cartCount: number;
}

let sessionBootstrap: Promise<SessionSnapshot | null> | null = null;

function loadSession(): Promise<SessionSnapshot | null> {
  sessionBootstrap ??= api<{ user: User }>('/auth/me', {}, false)
    .then(async ({ user }) => {
      const cart = await api<Cart>('/cart', {}, false);
      return { user, cartCount: cart.itemCount };
    })
    .catch(() => null);
  return sessionBootstrap;
}

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState(() => searchParams.get('search') ?? '');
  const searchInput = useRef<HTMLInputElement>(null);
  const searchTimer = useRef<number | null>(null);
  const { user, cartCount, setUser, setCartCount } = useStore();
  useEffect(() => {
    let active = true;
    void loadSession().then((session) => {
      if (!active) return;
      if (session) {
        setUser(session.user);
        setCartCount(session.cartCount);
      } else {
        setUser(null);
        setCartCount(getGuestCart().itemCount);
      }
    });
    return () => {
      active = false;
    };
  }, [setCartCount, setUser]);

  useEffect(() => {
    if (user) return;
    const syncGuestCount = () => setCartCount(getGuestCart().itemCount);
    window.addEventListener(GUEST_CART_EVENT, syncGuestCount);
    window.addEventListener('storage', syncGuestCount);
    return () => {
      window.removeEventListener(GUEST_CART_EVENT, syncGuestCount);
      window.removeEventListener('storage', syncGuestCount);
    };
  }, [setCartCount, user]);

  useEffect(() => {
    if (searchTimer.current !== null) {
      window.clearTimeout(searchTimer.current);
      searchTimer.current = null;
    }
  }, [pathname]);

  useEffect(
    () => () => {
      if (searchTimer.current !== null) window.clearTimeout(searchTimer.current);
    },
    [],
  );

  const navigateSearch = (value: string, replace = true) => {
    const params = new URLSearchParams(pathname === '/products' ? searchParams.toString() : '');
    const normalized = value.trim();
    if (normalized) params.set('search', normalized);
    else params.delete('search');
    params.delete('page');
    const destination = `/products${params.size ? `?${params}` : ''}`;
    if (replace) router.replace(destination, { scroll: false });
    else router.push(destination);
  };

  const updateSearch = (value: string) => {
    setSearch(value);
    if (searchTimer.current !== null) window.clearTimeout(searchTimer.current);
    searchTimer.current = window.setTimeout(() => {
      searchTimer.current = null;
      if (value.trim() || pathname === '/products') navigateSearch(value);
    }, 400);
  };

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    if (searchTimer.current !== null) window.clearTimeout(searchTimer.current);
    searchTimer.current = null;
    navigateSearch(search, false);
  };

  const toggleSearch = () => {
    setSearchOpen((current) => {
      const next = !current;
      if (next) window.setTimeout(() => searchInput.current?.focus(), 180);
      return next;
    });
  };
  const logout = async () => {
    await api('/auth/logout', { method: 'POST' }, false).catch(() => undefined);
    sessionBootstrap = null;
    setUser(null);
    setCartCount(getGuestCart().itemCount);
    router.push('/login?reason=signed-out');
    router.refresh();
  };
  const accountName = user?.name?.trim() || user?.email.split('@')[0] || '';
  const accountLabel = user?.role === 'admin' ? 'Admin account' : 'Customer account';
  const links = (
    <>
      <Link
        href="/products"
        prefetch={user ? undefined : false}
        onClick={() => setOpen(false)}
        className="hover:text-primary"
      >
        Products
      </Link>
      <Link
        href="/wishlist"
        prefetch={user ? undefined : false}
        onClick={() => setOpen(false)}
        className="inline-flex items-center gap-1.5 hover:text-primary"
      >
        <Heart size={18} /> Wishlist
      </Link>
      {user && (
        <Link href="/orders" onClick={() => setOpen(false)} className="hover:text-primary">
          Orders
        </Link>
      )}
      {user?.role === 'admin' && (
        <Link href="/admin" onClick={() => setOpen(false)} className="hover:text-primary">
          Admin
        </Link>
      )}
    </>
  );
  return (
    <header className="sticky top-0 z-40 border-b border-gray-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[90rem] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="text-xl font-bold tracking-tight text-ink">
          PlainShop
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-medium md:flex">{links}</nav>
        <div className="flex items-center gap-3 sm:gap-4">
          <form
            onSubmit={submitSearch}
            className={`flex items-center overflow-hidden rounded-full border bg-white transition-[width,opacity,border-color] duration-300 ease-out ${
              searchOpen
                ? 'w-44 border-gray-300 opacity-100 sm:w-56 lg:w-64'
                : 'w-0 border-transparent opacity-0'
            }`}
          >
            <Search className="ml-3 shrink-0 text-muted" size={17} />
            <input
              ref={searchInput}
              value={search}
              onChange={(event) => updateSearch(event.target.value)}
              aria-label="Search products"
              placeholder="Search products"
              className="h-10 min-w-0 flex-1 bg-transparent px-2 text-sm outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => updateSearch('')}
                aria-label="Clear search"
                className="mr-2 rounded-full p-1 text-muted hover:bg-gray-100 hover:text-ink"
              >
                <X size={15} />
              </button>
            )}
          </form>
          <button
            type="button"
            onClick={toggleSearch}
            aria-label={searchOpen ? 'Close product search' : 'Search products'}
            aria-expanded={searchOpen}
            className="rounded-full p-2 hover:bg-gray-100"
          >
            {searchOpen ? <X size={21} /> : <Search size={21} />}
          </button>
          <Link
            href="/cart"
            prefetch={user ? undefined : false}
            aria-label={`Cart with ${cartCount} items`}
            className="relative"
          >
            <ShoppingBag size={23} />
            <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-white">
              {cartCount}
            </span>
          </Link>
          {user ? (
            <>
              <Link
                href="/account"
                className="hidden items-center gap-2.5 border-l border-gray-200 pl-4 hover:text-primary lg:flex"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-sm font-bold uppercase text-primary">
                  {accountName.charAt(0)}
                </span>
                <span className="max-w-36 leading-tight">
                  <span className="block truncate text-sm font-semibold text-ink">
                    {accountName}
                  </span>
                  <span className="block text-xs text-muted">{accountLabel}</span>
                </span>
              </Link>
              <Link
                href="/account"
                aria-label="Open account"
                className="rounded-full p-2 hover:bg-gray-100 lg:hidden"
              >
                <UserRound size={21} />
              </Link>
              <button
                onClick={logout}
                className="hidden text-sm font-semibold text-muted hover:text-ink sm:block"
              >
                Log out
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="hidden rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-black sm:block"
            >
              Log in
            </Link>
          )}
          <button onClick={() => setOpen(!open)} aria-label="Toggle menu" className="md:hidden">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="flex flex-col gap-4 border-t border-gray-200 px-4 py-5 text-base font-medium md:hidden">
          {links}
          {user ? (
            <>
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="font-semibold text-ink">{accountName}</p>
                <p className="mt-1 text-sm text-muted">
                  {user.email} · {accountLabel}
                </p>
              </div>
              <Link
                href="/account"
                onClick={() => setOpen(false)}
                className="font-semibold text-primary"
              >
                Manage account
              </Link>
              <button onClick={logout} className="text-left text-red-600">
                Log out
              </button>
            </>
          ) : (
            <Link href="/login">Log in</Link>
          )}
        </nav>
      )}
    </header>
  );
}
