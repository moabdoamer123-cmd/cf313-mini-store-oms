import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-6 text-zinc-950">
      <section className="w-full max-w-3xl rounded-2xl bg-white p-8 shadow-sm sm:p-12">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
          Mini Store
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-5xl">
          Mini Store &amp; Order Management System
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-zinc-600">
          A single-store web application for product browsing, order management,
          and inventory.
        </p>
        <nav className="mt-8 flex flex-wrap gap-3" aria-label="Account">
          <Link
            href="/catalog"
            className="rounded-lg bg-emerald-800 px-5 py-3 font-medium text-white hover:bg-emerald-900"
          >
            Browse catalog
          </Link>
          <Link
            href="/cart"
            className="rounded-lg border border-zinc-300 px-5 py-3 font-medium hover:bg-zinc-50"
          >
            View cart
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-zinc-300 px-5 py-3 font-medium hover:bg-zinc-50"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="rounded-lg border border-zinc-300 px-5 py-3 font-medium hover:bg-zinc-50"
          >
            Create customer account
          </Link>
        </nav>
      </section>
    </main>
  );
}
