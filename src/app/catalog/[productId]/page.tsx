import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AddToCart } from "@/components/cart/add-to-cart";
import { RecommendationList } from "@/components/recommendations/recommendation-list";
import { getProductRecommendations } from "@/lib/analytics/recommendations";
import { getSession } from "@/lib/auth/session";
import { getPrismaClient } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Product details | Mini Store",
};

export const instant = false;

export default async function ProductDetailsPage({
  params,
}: PageProps<"/catalog/[productId]">) {
  const { productId } = await params;
  const product = await getPrismaClient().product.findFirst({
    where: { productId, isDiscontinued: false },
    select: {
      productId: true,
      name: true,
      category: true,
      price: true,
      stockQuantity: true,
    },
  });

  if (!product) {
    notFound();
  }

  const session = await getSession();
  const recommendations = await getProductRecommendations(
    [product.productId],
    session?.role === "customer" ? session.userId : null,
  );

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-10 text-zinc-950">
      <div className="mx-auto max-w-3xl">
        <Link href="/catalog" className="text-sm font-medium text-emerald-800 underline">
          Back to catalog
        </Link>
        <article className="mt-6 rounded-2xl bg-white p-8 shadow-sm sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
            {product.category}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            {product.name}
          </h1>
          <p className="mt-6 text-lg">
            Price: <span className="font-medium">{product.price.toFixed(2)}</span>
          </p>
          <p
            className={`mt-3 font-medium ${product.stockQuantity > 0 ? "text-emerald-800" : "text-red-700"}`}
          >
            {product.stockQuantity > 0
              ? `${product.stockQuantity} in stock`
              : "Out of stock"}
          </p>
          <AddToCart
            productId={product.productId}
            productName={product.name}
            stockQuantity={product.stockQuantity}
          />
        </article>
        <RecommendationList
          result={recommendations}
          title="Frequently bought together"
        />
      </div>
    </main>
  );
}
