import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { getRoleHome } from "@/lib/auth/roles";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Sign in | Mini Store",
};

export const instant = false;

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    redirect(getRoleHome(session.role));
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-6 py-12 text-zinc-950">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm sm:p-10">
        <Link href="/" className="text-sm font-semibold text-emerald-800">
          Mini Store
        </Link>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Sign in with your customer or Store Admin account.
        </p>
        <LoginForm />
        <p className="mt-6 text-sm text-zinc-600">
          New customer?{" "}
          <Link href="/register" className="font-medium text-emerald-800 underline">
            Create an account
          </Link>
        </p>
      </section>
    </main>
  );
}
