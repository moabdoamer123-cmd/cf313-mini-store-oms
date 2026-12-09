import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { requireRole } from "@/lib/auth/roles";

export const instant = false;

export default async function AdminPage() {
  await requireRole("admin");

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-12 text-zinc-950">
      <section className="mx-auto max-w-3xl rounded-2xl bg-white p-8 shadow-sm sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
          Store Admin
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">
          Store Admin portal
        </h1>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/admin/products"
            className="rounded-lg bg-emerald-800 px-5 py-3 font-medium text-white hover:bg-emerald-900"
          >
            Manage products and stock
          </Link>
          <Link
            href="/admin/orders"
            className="rounded-lg border border-zinc-300 px-5 py-3 font-medium hover:bg-zinc-50"
          >
            Manage orders
          </Link>
          <Link
            href="/admin/analytics"
            className="rounded-lg border border-zinc-300 px-5 py-3 font-medium hover:bg-zinc-50"
          >
            View KPI dashboard
          </Link>
          <Link
            href="/admin/forecasts"
            className="rounded-lg border border-zinc-300 px-5 py-3 font-medium hover:bg-zinc-50"
          >
            View demand forecasts
          </Link>
          <Link
            href="/admin/low-stock"
            className="rounded-lg border border-zinc-300 px-5 py-3 font-medium hover:bg-zinc-50"
          >
            View low-stock alerts
          </Link>
          <Link
            href="/admin/assistant"
            className="rounded-lg border border-zinc-300 px-5 py-3 font-medium hover:bg-zinc-50"
          >
            Ask the admin assistant
          </Link>
          <form action={logout}>
            <button
              type="submit"
              className="rounded-lg border border-zinc-300 px-5 py-3 font-medium hover:bg-zinc-50"
            >
              Sign out
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
