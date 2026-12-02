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
    console.error('Application error boundary', { digest: error.digest });
  }, [error]);
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="text-muted mt-3">Please try the request again.</p>
        <button
          className="mt-5 rounded-xl bg-slate-900 px-4 py-2 text-white"
          onClick={reset}
        >
          Try again
        </button>
      </div>
    </main>
  );
}
