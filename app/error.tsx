"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen grid place-items-center px-6">
      <div className="card max-w-md w-full p-8 text-center">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>
          Your tasks are safe. Try loading this page again.
        </p>
        <button type="button" onClick={reset} className="btn-primary mt-6 inline-flex px-4 py-2 text-sm">
          Try again
        </button>
      </div>
    </main>
  );
}
