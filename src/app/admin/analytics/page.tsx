import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getAdminKpiDashboard, KPI_TIME_ZONE } from "@/lib/analytics/kpis";
import { requireRole } from "@/lib/auth/roles";

export const metadata: Metadata = {
  title: "KPI dashboard | Mini Store",
};

export const instant = false;

type DashboardSearchParams = Promise<{
  start?: string | string[];
  end?: string | string[];
}>;

interface AdminAnalyticsPageProps {
  readonly searchParams: DashboardSearchParams;
}

interface DateRange {
  readonly start: string;
  readonly end: string;
}

function formatDateInTimeZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => parts.find((value) => value.type === type)?.value;
  const year = part("year");
  const month = part("month");
  const day = part("day");

  if (!year || !month || !day) {
    throw new Error(`Could not format a date in the ${timeZone} timezone.`);
  }

  return `${year}-${month}-${day}`;
}

function getDefaultDateRange(now: Date): DateRange {
  const end = formatDateInTimeZone(now, KPI_TIME_ZONE);
  const [year, month, day] = end.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1, day - 29))
    .toISOString()
    .slice(0, 10);

  return { start, end };
}

function isDateOnly(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  if (value.startsWith("0000-")) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function formatKpiValue(kpiName: string, value: number): string {
  return kpiName === "Order count"
    ? value.toLocaleString()
    : value.toFixed(2);
}

export default async function AdminAnalyticsPage({
  searchParams,
}: AdminAnalyticsPageProps) {
  await requireRole("admin");
  const params = await searchParams;
  const defaultRange = getDefaultDateRange(new Date());
  const hasRequestedRange = params.start !== undefined || params.end !== undefined;
  const startValue = isDateOnly(params.start) ? params.start : defaultRange.start;
  const endValue = isDateOnly(params.end) ? params.end : defaultRange.end;

  let dateRange: DateRange | null = defaultRange;
  let rangeError: string | null = null;
  if (hasRequestedRange) {
    if (!isDateOnly(params.start) || !isDateOnly(params.end)) {
      dateRange = null;
      rangeError = "Enter a valid start date and end date.";
    } else if (params.start > params.end) {
      dateRange = null;
      rangeError = "The start date must be on or before the end date.";
    } else {
      dateRange = { start: params.start, end: params.end };
    }
  }

  const dashboard = dateRange
    ? await getAdminKpiDashboard(dateRange.start, dateRange.end)
    : null;
  const periodLabel = dateRange
    ? `${dateRange.start} through ${dateRange.end} (${KPI_TIME_ZONE}, inclusive)`
    : null;

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-10 text-zinc-950">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm font-medium text-emerald-800 underline">
          Back to admin portal
        </Link>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">KPI dashboard</h1>
        <p className="mt-2 text-zinc-600">
          Plain SQL aggregates over orders and order items. CANCELLED orders are excluded.
        </p>

        <form
          method="get"
          className="mt-6 grid gap-4 rounded-xl border border-zinc-200 bg-white p-6 sm:grid-cols-[1fr_1fr_auto]"
        >
          <label className="grid gap-2 text-sm font-medium">
            Start date
            <input
              type="date"
              name="start"
              required
              defaultValue={startValue}
              className="rounded-lg border border-zinc-300 px-3 py-2"
            />
          </label>
          <label className="grid gap-2 text-sm font-medium">
            End date
            <input
              type="date"
              name="end"
              required
              defaultValue={endValue}
              className="rounded-lg border border-zinc-300 px-3 py-2"
            />
          </label>
          <button
            type="submit"
            className="self-end rounded-lg bg-emerald-800 px-5 py-2.5 font-medium text-white hover:bg-emerald-900"
          >
            Apply date range
          </button>
        </form>

        {rangeError ? (
          <p
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {rangeError}
          </p>
        ) : null}

        {dashboard && periodLabel ? (
          <>
            <section
              aria-label="Key performance indicators"
              className="mt-8 grid gap-4 md:grid-cols-3"
            >
              {dashboard.kpis.map((kpi) => (
                <article
                  key={kpi.kpiName}
                  className="rounded-xl border border-zinc-200 bg-white p-6"
                >
                  <h2 className="text-sm font-medium text-zinc-600">{kpi.kpiName}</h2>
                  <p className="mt-2 text-3xl font-semibold">
                    {formatKpiValue(kpi.kpiName, kpi.value)}
                  </p>
                  <dl className="mt-4 space-y-2 text-xs text-zinc-600">
                    <div>
                      <dt className="font-semibold">Data period</dt>
                      <dd>{periodLabel}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold">Calculation basis</dt>
                      <dd>{kpi.calculationBasis}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </section>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <RankingTable
                title="Customers by order count"
                periodLabel={periodLabel}
                calculationBasis="Top 10 customers ordered by qualifying order count, then total spend."
                emptyMessage="No qualifying customer orders in this date range."
                isEmpty={dashboard.customersByOrderCount.length === 0}
              >
                <thead className="bg-zinc-50 text-left text-sm">
                  <tr>
                    <th scope="col" className="px-4 py-3">Customer</th>
                    <th scope="col" className="px-4 py-3">Orders</th>
                    <th scope="col" className="px-4 py-3">Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {dashboard.customersByOrderCount.map((customer) => (
                    <tr key={customer.customerId}>
                      <td className="px-4 py-3">{customer.customerName}</td>
                      <td className="px-4 py-3">{customer.orderCount.toLocaleString()}</td>
                      <td className="px-4 py-3">{customer.totalSpend}</td>
                    </tr>
                  ))}
                </tbody>
              </RankingTable>

              <RankingTable
                title="Customers by total spend"
                periodLabel={periodLabel}
                calculationBasis="Top 10 customers ordered by total spend, then qualifying order count."
                emptyMessage="No qualifying customer orders in this date range."
                isEmpty={dashboard.customersBySpend.length === 0}
              >
                <thead className="bg-zinc-50 text-left text-sm">
                  <tr>
                    <th scope="col" className="px-4 py-3">Customer</th>
                    <th scope="col" className="px-4 py-3">Spend</th>
                    <th scope="col" className="px-4 py-3">Orders</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {dashboard.customersBySpend.map((customer) => (
                    <tr key={customer.customerId}>
                      <td className="px-4 py-3">{customer.customerName}</td>
                      <td className="px-4 py-3">{customer.totalSpend}</td>
                      <td className="px-4 py-3">{customer.orderCount.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </RankingTable>

              <RankingTable
                title="Best-selling order items"
                periodLabel={periodLabel}
                calculationBasis="Top 10 products ranked by the sum of ordered quantities; discontinued products remain included for historical sales."
                emptyMessage="No qualifying order items in this date range."
                isEmpty={dashboard.bestSellingItems.length === 0}
              >
                <thead className="bg-zinc-50 text-left text-sm">
                  <tr>
                    <th scope="col" className="px-4 py-3">Product</th>
                    <th scope="col" className="px-4 py-3">Quantity sold</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {dashboard.bestSellingItems.map((item) => (
                    <tr key={item.productId}>
                      <td className="px-4 py-3">{item.productName}</td>
                      <td className="px-4 py-3">{item.quantitySold.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </RankingTable>
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}

interface RankingTableProps {
  readonly title: string;
  readonly periodLabel: string;
  readonly calculationBasis: string;
  readonly emptyMessage: string;
  readonly isEmpty: boolean;
  readonly children: ReactNode;
}

function RankingTable({
  title,
  periodLabel,
  calculationBasis,
  emptyMessage,
  isEmpty,
  children,
}: RankingTableProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <h2 className="px-5 pt-5 text-lg font-semibold">{title}</h2>
      <table className="mt-2 w-full">
        <caption className="caption-top px-5 py-3 text-left text-xs text-zinc-600">
          Data period: {periodLabel}. Calculation basis: {calculationBasis}
        </caption>
        {children}
      </table>
      {isEmpty ? <p className="px-5 pb-5 text-sm text-zinc-600">{emptyMessage}</p> : null}
    </section>
  );
}
