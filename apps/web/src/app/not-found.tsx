import { Button } from '@ai-platform/ui';
export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center text-center">
      <div>
        <p className="text-muted">404 · Not found</p>
        <h1 className="mt-3 text-3xl font-semibold">
          This page doesn’t exist.
        </h1>
        <Button href="/" className="mt-6">
          Return home
        </Button>
      </div>
    </main>
  );
}
