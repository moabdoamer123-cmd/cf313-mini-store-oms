import Link from "next/link";
import type { Metadata } from "next";
import { getAdminDemandForecasts } from "@/lib/analytics/forecasts";
import { ANALYTICS_TIME_ZONE } from "@/lib/analytics/date-range";
import { requireRole } from "@/lib/auth/roles";

export const metadata: Metadata = {
  title: "Demand forecasts | Mini Store",
};

export const instant = false;

export default async function AdminForecastsPage() {
  await requireRole("admin");
  const dashboard = await getAdminDemandForecasts();
  const periodLabel =
    `${dashboard.historyRange.start} through ${dashboard.historyRange.end} ` +
    `(${ANALYTICS_TIME_ZONE}, inclusive)`;

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-10 text-zinc-950">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm font-medium text-emerald-800 underline">
          Back to admin portal
        </Link>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">
          Demand forecasts
        </h1>
        <p className="mt-2 text-zinc-600">
          Forecasted demand for each product is shown beside its current stock.
        </p>

        {dashboard.products.length === 0 ? (
          <p className="mt-6 rounded-xl border border-zinc-200 bg-white p-6 text-zinc-600">
            There are no products to forecast.
          </p>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
            <table className="w-full min-w-[720px]">
              <caption className="caption-top px-5 py-4 text-left text-sm text-zinc-600">
                Data period: {periodLabel}. For each product, the 28-day average
                daily demand is multiplied by the forecast horizon and rounded up
                to a whole unit. Demand is the sum of non-CANCELLED order-item
                quantities over the 28 complete calendar days.
              </caption>
              <thead className="bg-zinc-50 text-left text-sm">
                <tr>
                  <th scope="col" className="px-5 py-3">Product</th>
                  <th scope="col" className="px-5 py-3">Current stock</th>
                  <th scope="col" className="px-5 py-3">Next 7 days</th>
                  <th scope="col" className="px-5 py-3">Next 30 days</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {dashboard.products.map((product) => {
                  const forecast7Days = product.forecasts.find(
                    (forecast) => forecast.horizonDays === 7,
                  );
                  const forecast30Days = product.forecasts.find(
                    (forecast) => forecast.horizonDays === 30,
                  );
                  if (!forecast7Days || !forecast30Days) {
                    throw new Error(
                      `Forecast horizons are missing for product ${product.productId}.`,
                    );
                  }

                  return (
                    <tr key={product.productId}>
                      <th scope="row" className="px-5 py-4 text-left font-medium">
                        {product.productName}
                        {product.isDiscontinued ? (
                          <span className="ml-2 text-xs font-normal text-zinc-500">
                            Discontinued
                          </span>
                        ) : null}
                      </th>
                      <td className="px-5 py-4">{product.stockQuantity}</td>
                      <td className="px-5 py-4">
                        {forecast7Days.forecastQty.toLocaleString()} units
                      </td>
                      <td className="px-5 py-4">
                        {forecast30Days.forecastQty.toLocaleString()} units
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
