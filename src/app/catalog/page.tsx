import Link from "next/link";
import type { Metadata } from "next";
import type { Prisma } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Product catalog | Mini Store",
};

export const instant = false;

type CatalogSearchParams = {
  search?: string | string[];
  category?: string | string[];
};

function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value ?? "").trim();
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const params = await searchParams;
  const search = firstValue(params.search);
  const category = firstValue(params.category);
  const where: Prisma.ProductWhereInput = { isDiscontinued: false };

  if (search) {
    where.name = { contains: search, mode: "insensitive" };
  }
  if (category) {
    where.category = category;
  }

  const prisma = getPrismaClient();
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { name: "asc" },
      select: {
        productId: true,
        name: true,
        category: true,
        price: true,
        stockQuantity: true,
      },
    }),
    prisma.product.groupBy({
      by: ["category"],
      where: { isDiscontinued: false },
      orderBy: { category: "asc" },
    }),
  ]);

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-10 text-zinc-950">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="text-sm font-semibold text-emerald-800">
            Mini Store
          </Link>
          <nav className="flex gap-4">
            <Link href="/cart" className="text-sm font-medium text-emerald-800 underline">
              Cart
            </Link>
            <Link href="/login" className="text-sm font-medium text-emerald-800 underline">
              Sign in
            </Link>
          </nav>
        </header>

        <section className="mt-10">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
            Catalog
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Browse products
          </h1>
          <p className="mt-2 text-zinc-600">
            Product availability reflects the current inventory.
          </p>

          <form
            action="/catalog"
            method="get"
            className="mt-7 grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-[1fr_16rem_auto_auto] sm:items-end"
          >
            <div>
              <label htmlFor="search" className="mb-2 block text-sm font-medium">
                Search by name
              </label>
              <input
                id="search"
                name="search"
                type="search"
                defaultValue={search}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
              />
            </div>
            <div>
              <label htmlFor="category" className="mb-2 block text-sm font-medium">
                Category
              </label>
              <select
                id="category"
                name="category"
                defaultValue={category}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
              >
                <option value="">All categories</option>
                {categories.map(({ category: categoryName }) => (
                  <option key={categoryName} value={categoryName}>
                    {categoryName}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="rounded-lg bg-emerald-800 px-5 py-2.5 font-medium text-white hover:bg-emerald-900"
            >
              Apply filters
            </button>
            <Link
              href="/catalog"
              className="rounded-lg border border-zinc-300 px-5 py-2.5 text-center font-medium hover:bg-zinc-50"
            >
              Clear
            </Link>
          </form>

          <p className="mt-6 text-sm text-zinc-600" aria-live="polite">
            {products.length} {products.length === 1 ? "product" : "products"}
          </p>

          {products.length > 0 ? (
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <li key={product.productId}>
                  <article className="h-full rounded-xl border border-zinc-200 bg-white p-5">
                    <p className="text-sm text-zinc-500">{product.category}</p>
                    <h2 className="mt-2 text-lg font-semibold">
                      <Link
                        href={`/catalog/${encodeURIComponent(product.productId)}`}
                        className="hover:text-emerald-800"
                      >
                        {product.name}
                      </Link>
                    </h2>
                    <p className="mt-4 text-sm">
                      Price: <span className="font-medium">{product.price.toFixed(2)}</span>
                    </p>
                    <p
                      className={`mt-2 text-sm font-medium ${product.stockQuantity > 0 ? "text-emerald-800" : "text-red-700"}`}
                    >
                      {product.stockQuantity > 0
                        ? `${product.stockQuantity} in stock`
                        : "Out of stock"}
                    </p>
                  </article>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-xl border border-zinc-200 bg-white p-6 text-zinc-600">
              No products match these filters.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
