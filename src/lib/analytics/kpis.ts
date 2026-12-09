import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { AnalyticsDataRange, KPI } from "@/lib/analytics/types";
import { getPrismaClient } from "@/lib/prisma";

export const KPI_TIME_ZONE = "Africa/Cairo";
const RANKING_LIMIT = 10;

interface DateBounds {
  readonly startEpochMs: bigint;
  readonly endExclusiveEpochMs: bigint;
}

interface KPIAggregate {
  readonly orderCount: number;
  readonly totalRevenue: Prisma.Decimal;
}

interface CustomerRankingRow {
  readonly customerId: string;
  readonly customerName: string;
  readonly orderCount: number;
  readonly totalSpend: Prisma.Decimal;
}

interface BestSellingItemRow {
  readonly productId: string;
  readonly productName: string;
  readonly quantitySold: bigint;
}

export interface CustomerRanking {
  readonly customerId: string;
  readonly customerName: string;
  readonly orderCount: number;
  readonly totalSpend: string;
}

export interface BestSellingItem {
  readonly productId: string;
  readonly productName: string;
  readonly quantitySold: number;
}

export interface AdminKpiDashboard {
  readonly kpis: readonly KPI[];
  readonly dataRange: AnalyticsDataRange;
  readonly customersByOrderCount: readonly CustomerRanking[];
  readonly customersBySpend: readonly CustomerRanking[];
  readonly bestSellingItems: readonly BestSellingItem[];
}

export async function getAdminKpiDashboard(
  startDate: string,
  endDate: string,
): Promise<AdminKpiDashboard> {
  const prisma = getPrismaClient();
  const [bounds] = await prisma.$queryRaw<DateBounds[]>(Prisma.sql`
    SELECT
      (EXTRACT(EPOCH FROM (
        CAST(${startDate} AS date)::timestamp AT TIME ZONE ${KPI_TIME_ZONE}
      )) * 1000)::bigint AS "startEpochMs",
      (EXTRACT(EPOCH FROM (
        (CAST(${endDate} AS date) + 1)::timestamp AT TIME ZONE ${KPI_TIME_ZONE}
      )) * 1000)::bigint AS "endExclusiveEpochMs"
  `);

  if (!bounds) {
    throw new Error("The KPI date range could not be calculated.");
  }

  const startMilliseconds = Number(bounds.startEpochMs);
  const endExclusiveMilliseconds = Number(bounds.endExclusiveEpochMs);
  const start = new Date(startMilliseconds);
  const endExclusive = new Date(endExclusiveMilliseconds);
  if (
    !Number.isSafeInteger(startMilliseconds) ||
    !Number.isSafeInteger(endExclusiveMilliseconds) ||
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(endExclusive.getTime())
  ) {
    throw new Error("The KPI date range returned an invalid timestamp.");
  }

  const orderFilter = Prisma.sql`
    o."orderDate" >= (
      CAST(${startDate} AS date)::timestamp AT TIME ZONE ${KPI_TIME_ZONE}
    )
    AND o."orderDate" < (
      (CAST(${endDate} AS date) + 1)::timestamp AT TIME ZONE ${KPI_TIME_ZONE}
    )
    AND o."status" <> 'CANCELLED'::"OrderStatus"
  `;

  const [aggregateRows, customerCountRows, customerSpendRows, itemRows] =
    await Promise.all([
      prisma.$queryRaw<KPIAggregate[]>(Prisma.sql`
        SELECT
          COUNT(*)::int AS "orderCount",
          COALESCE(SUM(o."totalAmount"), 0)::numeric AS "totalRevenue"
        FROM "Order" AS o
        WHERE ${orderFilter}
      `),
      prisma.$queryRaw<CustomerRankingRow[]>(Prisma.sql`
        SELECT
          c."userId" AS "customerId",
          u."name" AS "customerName",
          COUNT(o."orderId")::int AS "orderCount",
          SUM(o."totalAmount")::numeric AS "totalSpend"
        FROM "Order" AS o
        JOIN "Customer" AS c ON c."userId" = o."customerId"
        JOIN "User" AS u ON u."userId" = c."userId"
        WHERE ${orderFilter}
        GROUP BY c."userId", u."name"
        ORDER BY
          COUNT(o."orderId") DESC,
          SUM(o."totalAmount") DESC,
          u."name" ASC,
          c."userId" ASC
        LIMIT ${RANKING_LIMIT}
      `),
      prisma.$queryRaw<CustomerRankingRow[]>(Prisma.sql`
        SELECT
          c."userId" AS "customerId",
          u."name" AS "customerName",
          COUNT(o."orderId")::int AS "orderCount",
          SUM(o."totalAmount")::numeric AS "totalSpend"
        FROM "Order" AS o
        JOIN "Customer" AS c ON c."userId" = o."customerId"
        JOIN "User" AS u ON u."userId" = c."userId"
        WHERE ${orderFilter}
        GROUP BY c."userId", u."name"
        ORDER BY
          SUM(o."totalAmount") DESC,
          COUNT(o."orderId") DESC,
          u."name" ASC,
          c."userId" ASC
        LIMIT ${RANKING_LIMIT}
      `),
      prisma.$queryRaw<BestSellingItemRow[]>(Prisma.sql`
        SELECT
          p."productId" AS "productId",
          p."name" AS "productName",
          SUM(oi."quantity")::bigint AS "quantitySold"
        FROM "OrderItem" AS oi
        JOIN "Order" AS o ON o."orderId" = oi."orderId"
        JOIN "Product" AS p ON p."productId" = oi."productId"
        WHERE ${orderFilter}
        GROUP BY p."productId", p."name"
        ORDER BY SUM(oi."quantity") DESC, p."name" ASC, p."productId" ASC
        LIMIT ${RANKING_LIMIT}
      `),
    ]);

  const [aggregate] = aggregateRows;
  if (!aggregate) {
    throw new Error("The KPI aggregate query returned no result.");
  }

  const dataRange = {
    start,
    end: new Date(endExclusiveMilliseconds - 1),
  };
  const orderCount = aggregate.orderCount;
  const totalRevenue = aggregate.totalRevenue;
  const averageOrderValue =
    orderCount === 0
      ? new Prisma.Decimal(0)
      : totalRevenue.dividedBy(orderCount);
  const computedAt = new Date();
  const kpis: KPI[] = [
    {
      kpiName: "Total revenue",
      value: Number(totalRevenue.toFixed(2)),
      computedAt,
      sourceQuery: 'SUM("Order"."totalAmount")',
      dataRange,
      calculationBasis:
        "Sum of totalAmount for orders in the selected period, excluding CANCELLED orders.",
    },
    {
      kpiName: "Order count",
      value: orderCount,
      computedAt,
      sourceQuery: 'COUNT("Order"."orderId")',
      dataRange,
      calculationBasis:
        "Count of orders in the selected period, excluding CANCELLED orders.",
    },
    {
      kpiName: "Average order value",
      value: Number(averageOrderValue.toFixed(2)),
      computedAt,
      sourceQuery: 'SUM("Order"."totalAmount") / COUNT("Order"."orderId")',
      dataRange,
      calculationBasis:
        "Total revenue divided by the qualifying order count; zero when no qualifying orders exist.",
    },
  ];

  return {
    kpis,
    dataRange,
    customersByOrderCount: customerCountRows.map(toCustomerRanking),
    customersBySpend: customerSpendRows.map(toCustomerRanking),
    bestSellingItems: itemRows.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      quantitySold: Number(item.quantitySold),
    })),
  };
}

function toCustomerRanking(row: CustomerRankingRow): CustomerRanking {
  return {
    customerId: row.customerId,
    customerName: row.customerName,
    orderCount: row.orderCount,
    totalSpend: row.totalSpend.toFixed(2),
  };
}
