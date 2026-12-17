import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Footer } from '@/components/footer';
import { Navbar } from '@/components/navbar';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'PlainShop', template: '%s | PlainShop' },
  description: 'Useful products, clearly presented and easy to buy.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning className="font-sans antialiased">
        <Suspense
          fallback={<div className="h-16 border-b border-gray-200 bg-white" aria-hidden="true" />}
        >
          <Navbar />
        </Suspense>
        <main className="min-h-[70vh]">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
