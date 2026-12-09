import Link from "next/link";
import type { Metadata } from "next";
import { AssistantForm } from "@/components/admin/assistant-form";
import { requireRole } from "@/lib/auth/roles";

export const metadata: Metadata = {
  title: "Admin assistant | Mini Store",
};

export const instant = false;

export default async function AdminAssistantPage() {
  await requireRole("admin");

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-10 text-zinc-950">
      <div className="mx-auto max-w-4xl">
        <Link href="/admin" className="text-sm font-medium text-emerald-800 underline">
          Back to admin portal
        </Link>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">
          Admin assistant
        </h1>
        <p className="mt-2 text-zinc-600">
          Questions are matched to a fixed set of read-only, parameterized
          database queries. No external AI service is used.
        </p>
        <div className="mt-6">
          <AssistantForm />
        </div>
      </div>
    </main>
  );
}
