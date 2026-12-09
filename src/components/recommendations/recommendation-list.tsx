"use client";

import Link from "next/link";
import type { ProductRecommendationResults } from "@/lib/analytics/recommendations";

function formatPeriod(start: Date, end: Date): string {
  return `${new Date(start).toISOString()} through ${new Date(end).toISOString()} (inclusive)`;
}

export function RecommendationList({
  result,
  title = "Recommended products",
}: {
  result: ProductRecommendationResults;
  title?: string;
}) {
  return (
    <section
      aria-label={title}
      className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8"
    >
      <h2 className="text-xl font-semibold">{title}</h2>
      {result.recommendations.length === 0 ? (
        <p className="mt-3 text-sm text-zinc-600">
          {result.hasHistoricalOrders
            ? "No in-stock recommendations are available from the order history."
            : "No non-cancelled order history is available for recommendations yet."}
        </p>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {result.recommendations.map((recommendation) => (
            <li
              key={recommendation.productId}
              className="rounded-xl border border-zinc-200 p-4"
            >
              <p className="text-xs font-medium uppercase tracking-wide text-emerald-800">
                {recommendation.category}
              </p>
              <h3 className="mt-1 font-semibold">
                <Link
                  href={`/catalog/${encodeURIComponent(recommendation.productId)}`}
                  className="hover:text-emerald-800"
                >
                  {recommendation.productName}
                </Link>
              </h3>
              <p className="mt-2 text-sm">Price: {recommendation.price}</p>
              <p className="mt-1 text-sm text-zinc-600">
                {recommendation.basis === "co-purchase"
                  ? `Purchased together in ${recommendation.score} non-cancelled ${
                      recommendation.score === 1 ? "order" : "orders"
                    }`
                  : `Sold ${recommendation.score} units in non-cancelled orders`}
              </p>
              <dl className="mt-3 space-y-2 border-t border-zinc-200 pt-3 text-xs text-zinc-600">
                <div>
                  <dt className="font-semibold">Data period</dt>
                  <dd>{formatPeriod(
                    recommendation.dataRange.start,
                    recommendation.dataRange.end,
                  )}</dd>
                </div>
                <div>
                  <dt className="font-semibold">Calculation basis</dt>
                  <dd>{recommendation.calculationBasis}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
