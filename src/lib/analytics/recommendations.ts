import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { AnalyticsDataRange, Recommendation } from "@/lib/analytics/types";
import { getPrismaClient } from "@/lib/prisma";

const RECOMMENDATION_LIMIT = 5;

interface RecommendationHistoryRow {
  readonly start: Date | null;
  readonly end: Date | null;
  readonly orderCount: number;
}

interface RecommendationRow {
  readonly productId: string;
  readonly productName: string;
  readonly category: string;
  readonly price: Prisma.Decimal;
  readonly coPurchaseOrders: bigint;
  readonly unitsSold: bigint;
  readonly customerCategoryOrders: bigint;
}

export interface ProductRecommendation extends Recommendation {
  readonly productName: string;
  readonly category: string;
  readonly price: string;
  readonly basis: "co-purchase" | "global-popularity";
}

export interface ProductRecommendationResults {
  readonly recommendations: readonly ProductRecommendation[];
  readonly dataRange: AnalyticsDataRange;
  readonly hasHistoricalOrders: boolean;
  readonly generatedAt: Date;
  readonly basis: "co-purchase" | "global-popularity";
}

export async function getProductRecommendations(
  contextProductIds: readonly string[],
  customerId: string | null,
): Promise<ProductRecommendationResults> {
  const prisma = getPrismaClient();
  const generatedAt = new Date();
  const contextIds = [...new Set(contextProductIds)];
  const hasContextProducts = contextIds.length > 0;
  const anchorProducts = hasContextProducts
    ? Prisma.sql`
        SELECT unnest(ARRAY[${Prisma.join(
          contextIds.map((productId) => Prisma.sql`${productId}`),
        )}]::text[]) AS "productId"
      `
    : Prisma.sql`SELECT NULL::text AS "productId" WHERE FALSE`;
  const customerCategoryAffinity = customerId
    ? Prisma.sql`
        SELECT
          p."category",
        COUNT(DISTINCT o."orderId")::bigint AS "categoryOrderCount"
        FROM "OrderItem" AS oi
        JOIN "Order" AS o ON o."orderId" = oi."orderId"
        JOIN "Product" AS p ON p."productId" = oi."productId"
        WHERE
          o."customerId" = ${customerId}
          AND o."status" <> 'CANCELLED'::"OrderStatus"
        GROUP BY p."category"
      `
    : Prisma.sql`
        SELECT NULL::text AS "category", 0::bigint AS "categoryOrderCount"
        WHERE FALSE
      `;

  const [historyRows, recommendationRows] = await Promise.all([
    prisma.$queryRaw<RecommendationHistoryRow[]>(Prisma.sql`
      SELECT
        MIN(o."orderDate") AS "start",
        MAX(o."orderDate") AS "end",
        COUNT(*)::int AS "orderCount"
      FROM "Order" AS o
      WHERE o."status" <> 'CANCELLED'::"OrderStatus"
    `),
    prisma.$queryRaw<RecommendationRow[]>(Prisma.sql`
      WITH
        anchors AS (
          ${anchorProducts}
        ),
        co_purchase_orders AS (
          SELECT DISTINCT o."orderId"
          FROM "Order" AS o
          JOIN "OrderItem" AS oi ON oi."orderId" = o."orderId"
          JOIN anchors AS a ON a."productId" = oi."productId"
          WHERE o."status" <> 'CANCELLED'::"OrderStatus"
        ),
        co_purchase_counts AS (
          SELECT
            oi."productId",
            COUNT(DISTINCT oi."orderId")::bigint AS "orderCount"
          FROM "OrderItem" AS oi
          JOIN co_purchase_orders AS co ON co."orderId" = oi."orderId"
          GROUP BY oi."productId"
        ),
        global_sales AS (
          SELECT
            oi."productId",
            SUM(oi."quantity")::bigint AS "unitsSold"
          FROM "OrderItem" AS oi
          JOIN "Order" AS o ON o."orderId" = oi."orderId"
          WHERE o."status" <> 'CANCELLED'::"OrderStatus"
          GROUP BY oi."productId"
        ),
        customer_category_affinity AS (
          ${customerCategoryAffinity}
        )
      SELECT
        p."productId" AS "productId",
        p."name" AS "productName",
        p."category" AS "category",
        p."price" AS "price",
        COALESCE(cc."orderCount", 0)::bigint AS "coPurchaseOrders",
        COALESCE(gs."unitsSold", 0)::bigint AS "unitsSold",
        COALESCE(cca."categoryOrderCount", 0)::bigint AS "customerCategoryOrders"
      FROM "Product" AS p
      LEFT JOIN co_purchase_counts AS cc ON cc."productId" = p."productId"
      LEFT JOIN global_sales AS gs ON gs."productId" = p."productId"
      LEFT JOIN customer_category_affinity AS cca ON cca."category" = p."category"
      WHERE
        p."stockQuantity" > 0
        AND p."isDiscontinued" = FALSE
        AND NOT EXISTS (
          SELECT 1 FROM anchors AS a WHERE a."productId" = p."productId"
        )
        AND (
          (${hasContextProducts} = TRUE AND COALESCE(cc."orderCount", 0) > 0)
          OR (${hasContextProducts} = FALSE AND COALESCE(gs."unitsSold", 0) > 0)
        )
      ORDER BY
        CASE WHEN ${hasContextProducts}
          THEN COALESCE(cc."orderCount", 0)
          ELSE COALESCE(gs."unitsSold", 0)
        END DESC,
        COALESCE(cca."categoryOrderCount", 0) DESC,
        p."name" ASC,
        p."productId" ASC
      LIMIT ${RECOMMENDATION_LIMIT}
    `),
  ]);

  const history = historyRows[0];
  if (!history) {
    throw new Error("Recommendation history query returned no result.");
  }
  const hasHistoricalOrders = history.orderCount > 0;
  const dataRange =
    history.start && history.end
      ? { start: history.start, end: history.end }
      : { start: generatedAt, end: generatedAt };
  const basis = hasContextProducts ? "co-purchase" : "global-popularity";
  const categoryAffinityBasis = customerId
    ? "Customer's distinct historical non-CANCELLED orders containing the candidate category break ties."
    : "No customer category affinity is available; product name and ID break ties.";
  const calculationBasis = hasContextProducts
    ? `Top ${RECOMMENDATION_LIMIT} in-stock active products by count of non-CANCELLED orders containing both a viewed/cart product and the recommended product; ${categoryAffinityBasis}`
    : `Top ${RECOMMENDATION_LIMIT} in-stock active products by total units sold in non-CANCELLED orders; ${categoryAffinityBasis}`;

  return {
    recommendations: recommendationRows.map((row) => {
      const score =
        basis === "co-purchase" ? row.coPurchaseOrders : row.unitsSold;
      const numericScore = Number(score);
      if (!Number.isSafeInteger(numericScore) || numericScore < 1) {
        throw new Error(
          `Recommendation score exceeded the safe range for product ${row.productId}.`,
        );
      }

      const recommendation: Recommendation = {
        productId: row.productId,
        score: numericScore,
        generatedAt,
        dataRange,
        calculationBasis,
      };

      return {
        ...recommendation,
        productName: row.productName,
        category: row.category,
        price: row.price.toFixed(2),
        basis,
      };
    }),
    dataRange,
    hasHistoricalOrders,
    generatedAt,
    basis,
  };
}
