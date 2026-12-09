import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type {
  AnalyticsDataRange,
  DemandForecast,
} from "@/lib/analytics/types";
import {
  ANALYTICS_TIME_ZONE,
  getAnalyticsDataRange,
  getPreviousCompleteDaysRange,
  type DateOnlyRange,
} from "@/lib/analytics/date-range";
import { getPrismaClient } from "@/lib/prisma";

const HISTORY_DAYS = 28;
const FORECAST_HORIZONS = [7, 30] as const;
const FORECAST_METHOD = "28-day moving average";

interface ProductForecastRow {
  readonly productId: string;
  readonly productName: string;
  readonly stockQuantity: number;
  readonly isDiscontinued: boolean;
  readonly forecast7Days: bigint;
  readonly forecast30Days: bigint;
}

export interface ProductDemandForecast {
  readonly productId: string;
  readonly productName: string;
  readonly stockQuantity: number;
  readonly isDiscontinued: boolean;
  readonly forecasts: readonly DemandForecast[];
}

export interface AdminForecastDashboard {
  readonly historyRange: DateOnlyRange;
  readonly dataRange: AnalyticsDataRange;
  readonly generatedAt: Date;
  readonly products: readonly ProductDemandForecast[];
}

export async function getAdminDemandForecasts(
  now: Date = new Date(),
): Promise<AdminForecastDashboard> {
  const historyRange = getPreviousCompleteDaysRange(
    HISTORY_DAYS,
    now,
    ANALYTICS_TIME_ZONE,
  );
  const dataRange = await getAnalyticsDataRange(
    historyRange.start,
    historyRange.end,
    ANALYTICS_TIME_ZONE,
  );
  const rows = await getPrismaClient().$queryRaw<ProductForecastRow[]>(Prisma.sql`
    WITH historical_demand AS (
      SELECT
        oi."productId",
        SUM(oi."quantity")::numeric AS "unitsSold"
      FROM "OrderItem" AS oi
      JOIN "Order" AS o ON o."orderId" = oi."orderId"
      WHERE
        o."orderDate" >= (
          CAST(${historyRange.start} AS date)::timestamp
            AT TIME ZONE ${ANALYTICS_TIME_ZONE}
        )
        AND o."orderDate" < (
          (CAST(${historyRange.end} AS date) + 1)::timestamp
            AT TIME ZONE ${ANALYTICS_TIME_ZONE}
        )
        AND o."status" <> 'CANCELLED'::"OrderStatus"
      GROUP BY oi."productId"
    )
    SELECT
      p."productId" AS "productId",
      p."name" AS "productName",
      p."stockQuantity" AS "stockQuantity",
      p."isDiscontinued" AS "isDiscontinued",
      CEIL(COALESCE(hd."unitsSold", 0) / ${HISTORY_DAYS} * 7)::bigint
        AS "forecast7Days",
      CEIL(COALESCE(hd."unitsSold", 0) / ${HISTORY_DAYS} * 30)::bigint
        AS "forecast30Days"
    FROM "Product" AS p
    LEFT JOIN historical_demand AS hd ON hd."productId" = p."productId"
    ORDER BY p."name" ASC, p."productId" ASC
  `);

  const generatedAt = new Date();
  return {
    historyRange,
    dataRange,
    generatedAt,
    products: rows.map((row) => ({
      productId: row.productId,
      productName: row.productName,
      stockQuantity: row.stockQuantity,
      isDiscontinued: row.isDiscontinued,
      forecasts: FORECAST_HORIZONS.map((horizonDays) => ({
        forecastId: `${row.productId}:${horizonDays}`,
        productId: row.productId,
        horizonDays,
        forecastQty: toForecastQuantity(
          horizonDays === 7 ? row.forecast7Days : row.forecast30Days,
        ),
        method: FORECAST_METHOD,
        generatedAt,
        dataRange,
        calculationBasis:
          `Ceiling of total qualifying units in the previous ${HISTORY_DAYS} ` +
          `complete calendar days divided by ${HISTORY_DAYS}, then multiplied ` +
          `by ${horizonDays}; CANCELLED orders excluded.`,
      })),
    })),
  };
}

function toForecastQuantity(quantity: bigint): number {
  const value = Number(quantity);
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("A demand forecast exceeded the safe whole-unit range.");
  }
  return value;
}
