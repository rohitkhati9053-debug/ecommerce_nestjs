'use client';

import { useEffect } from 'react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-primary">Connection issue</p>
      <h1 className="mt-3 text-3xl font-bold">We could not load this page</h1>
      <p className="mt-4 leading-7 text-muted">
        The store service may be temporarily unavailable. Please wait a moment and try again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-7 min-h-11 rounded-md bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
      >
        Try again
      </button>
    </section>
  );
}
