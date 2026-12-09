import Link from "next/link";
import type { Metadata } from "next";
import { ProductDiscontinuationForm, ProductEditor } from "@/components/admin/product-forms";
import { requireRole } from "@/lib/auth/roles";
import { getPrismaClient } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Manage products | Mini Store",
};

export const instant = false;

export default async function AdminProductsPage() {
  await requireRole("admin");
  const products = await getPrismaClient().product.findMany({
    orderBy: [{ isDiscontinued: "asc" }, { name: "asc" }],
  });

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-10 text-zinc-950">
      <div className="mx-auto max-w-5xl">
        <Link href="/admin" className="text-sm font-medium text-emerald-800 underline">
          Back to admin portal
        </Link>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">Manage products</h1>
        <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-6">
          <h2 className="text-xl font-semibold">Add product</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Set product details and the current stock quantity.
          </p>
          <div className="mt-5">
            <ProductEditor />
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-semibold">Products ({products.length})</h2>
          <ul className="mt-4 space-y-4">
            {products.map((product) => (
              <li
                key={product.productId}
                className="rounded-xl border border-zinc-200 bg-white p-6"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold">{product.name}</h3>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      product.isDiscontinued
                        ? "bg-zinc-100 text-zinc-700"
                        : "bg-emerald-50 text-emerald-800"
                    }`}
                  >
                    {product.isDiscontinued ? "Discontinued" : "In catalog"}
                  </span>
                </div>
                <ProductEditor
                  product={{
                    ...product,
                    price: product.price.toFixed(2),
                  }}
                />
                <ProductDiscontinuationForm
                  productId={product.productId}
                  isDiscontinued={product.isDiscontinued}
                />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
