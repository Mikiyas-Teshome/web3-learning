import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto grid max-w-xl place-items-center px-5 py-32 text-center">
      <div className="font-mono text-sm text-muted">0x404</div>
      <h1 className="mt-2 font-display text-5xl">Block not found</h1>
      <p className="mt-3 text-muted">That page was never mined.</p>
      <Link href="/" className="mt-6 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-bg">
        Back to dashboard
      </Link>
    </main>
  );
}
