import Link from "next/link";
import type { Metadata } from "next";
import { getAdminLowStockAlerts } from "@/lib/analytics/low-stock-alerts";
import { ANALYTICS_TIME_ZONE } from "@/lib/analytics/date-range";
import { requireRole } from "@/lib/auth/roles";

export const metadata: Metadata = {
  title: "Low-stock alerts | Mini Store",
};

export const instant = false;

export default async function AdminLowStockPage() {
  await requireRole("admin");
  const dashboard = await getAdminLowStockAlerts();
  const periodLabel =
    `${dashboard.historyRange.start} through ${dashboard.historyRange.end} ` +
    `(${ANALYTICS_TIME_ZONE}, inclusive)`;

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-10 text-zinc-950">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm font-medium text-emerald-800 underline">
          Back to admin portal
        </Link>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">Low-stock alerts</h1>
        <p className="mt-2 text-zinc-600">
          Active products at or below their 7-day forecast, prioritized by largest
          demand shortfall. Discontinued products are excluded.
        </p>

        <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5 text-sm text-zinc-600">
          <h2 className="font-semibold text-zinc-900">
            Forecast period and calculation basis
          </h2>
          <p className="mt-2">Data period: {periodLabel}.</p>
          <p className="mt-1">
            The 7-day demand forecast uses non-CANCELLED order-item quantities
            from the previous 28 complete calendar days, divides their total by
            28, multiplies by 7, and rounds up to a whole unit.
          </p>
          <p className="mt-1">
            An alert is raised when current stock is at or below forecast demand.
            Recommended restock is max(0, 2 times forecast demand minus current
            stock). Alerts are ordered by forecast demand minus current stock,
            largest first; discontinued products are excluded.
          </p>
        </section>

        {dashboard.alerts.length === 0 ? (
          <p className="mt-6 rounded-xl border border-zinc-200 bg-white p-6 text-zinc-600">
            There are no low-stock alerts for the selected forecast period.
          </p>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
            <table className="w-full min-w-[760px]">
              <caption className="caption-top px-5 py-4 text-left text-sm text-zinc-600">
                Low-stock alerts for products prioritized by forecast demand
                minus current stock.
              </caption>
              <thead className="bg-zinc-50 text-left text-sm">
                <tr>
                  <th scope="col" className="px-5 py-3">Product</th>
                  <th scope="col" className="px-5 py-3">Current stock</th>
                  <th scope="col" className="px-5 py-3">7-day demand</th>
                  <th scope="col" className="px-5 py-3">Demand shortfall</th>
                  <th scope="col" className="px-5 py-3">Recommended restock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {dashboard.alerts.map(({ productName, alert }) => (
                  <tr key={alert.alertId}>
                    <th scope="row" className="px-5 py-4 text-left font-medium">
                      {productName}
                    </th>
                    <td className="px-5 py-4">{alert.currentQty}</td>
                    <td className="px-5 py-4">{alert.forecastedDemand} units</td>
                    <td className="px-5 py-4">
                      {alert.forecastedDemand - alert.currentQty} units
                    </td>
                    <td className="px-5 py-4">{alert.suggestedReorderQty} units</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
