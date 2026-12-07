import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen grid place-items-center px-6">
      <div className="card max-w-md w-full p-8 text-center">
        <h1 className="text-2xl font-semibold">That page doesn’t exist</h1>
        <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>
          The link may be old or mistyped. Your tasks are right where you left them.
        </p>
        <Link href="/" className="btn-primary mt-6 inline-flex px-4 py-2 text-sm">
          Back to tasks
        </Link>
      </div>
    </main>
  );
}
