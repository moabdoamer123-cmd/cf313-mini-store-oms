import { logout } from "@/app/actions/auth";
import { requireRole } from "@/lib/auth/roles";

export const instant = false;

export default async function CustomerPage() {
  await requireRole("customer");

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-12 text-zinc-950">
      <section className="mx-auto max-w-3xl rounded-2xl bg-white p-8 shadow-sm sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
          Customer
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">
          Your Mini Store account
        </h1>
        <form action={logout} className="mt-8">
          <button
            type="submit"
            className="rounded-lg border border-zinc-300 px-4 py-2.5 font-medium hover:bg-zinc-50"
          >
            Sign out
          </button>
        </form>
      </section>
    </main>
  );
}
