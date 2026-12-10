import "server-only";
import { Prisma } from "@/generated/prisma/client";
import {
  ANALYTICS_TIME_ZONE,
  formatDateInTimeZone,
} from "@/lib/analytics/date-range";
import { getPrismaClient } from "@/lib/prisma";

const RANKING_LIMIT = 10;

type AssistantIntent =
  | "customers-by-order-count"
  | "customers-by-spend"
  | "best-selling-products"
  | "sales-summary"
  | "average-order-value";

type RequestedPeriod =
  | { readonly kind: "all-time" }
  | { readonly kind: "date-range"; readonly start: string; readonly end: string };

export interface AdminAssistantFigure {
  readonly label: string;
  readonly value: string;
}

export interface AdminAssistantSection {
  readonly title: string;
  readonly answer: string;
  readonly calculationBasis: string;
  readonly figures: readonly AdminAssistantFigure[];
}

export interface AdminAssistantResult {
  readonly question: string;
  readonly dataPeriod: string;
  readonly sections: readonly AdminAssistantSection[];
}

interface DateBoundsRow {
  readonly start: Date | null;
  readonly end: Date | null;
}

interface SalesAggregateRow {
  readonly orderCount: number;
  readonly totalRevenue: Prisma.Decimal;
}

interface CustomerRankingRow {
  readonly customerId: string;
  readonly customerName: string;
  readonly orderCount: number;
  readonly totalSpend: Prisma.Decimal;
}

interface BestSellingProductRow {
  readonly productId: string;
  readonly productName: string;
  readonly quantitySold: bigint;
}

interface ParsedQuestion {
  readonly intents: readonly AssistantIntent[];
  readonly period: RequestedPeriod;
}

type ParseResult =
  | { readonly question: ParsedQuestion }
  | { readonly error: string };

export async function answerAdminQuestion(
  questionText: string,
  now: Date = new Date(),
): Promise<AdminAssistantResult> {
  const parsed = parseAdminQuestion(questionText, now);
  if ("error" in parsed) {
    throw new UnsupportedAssistantQuestionError(parsed.error);
  }

  const { period } = parsed.question;
  let orderFilter: Prisma.Sql;
  let dataPeriod: string;

  if (period.kind === "all-time") {
    const [bounds] = await getPrismaClient().$queryRaw<DateBoundsRow[]>(Prisma.sql`
      SELECT
        MIN(o."orderDate") AS "start",
        MAX(o."orderDate") AS "end"
      FROM "Order" AS o
      WHERE o."status" <> 'CANCELLED'::"OrderStatus"
    `);
    if (!bounds) {
      throw new Error("The assistant could not determine the available data period.");
    }

    orderFilter = Prisma.sql`o."status" <> 'CANCELLED'::"OrderStatus"`;
    dataPeriod =
      bounds.start && bounds.end
        ? `All available non-CANCELLED orders, from ${bounds.start.toISOString()} through ${bounds.end.toISOString()} (UTC timestamps).`
        : "All available history; there are no non-CANCELLED orders.";
  } else {
    orderFilter = Prisma.sql`
      o."orderDate" >= (
        CAST(${period.start} AS date)::timestamp AT TIME ZONE ${ANALYTICS_TIME_ZONE}
      )
      AND o."orderDate" < (
        (CAST(${period.end} AS date) + 1)::timestamp AT TIME ZONE ${ANALYTICS_TIME_ZONE}
      )
      AND o."status" <> 'CANCELLED'::"OrderStatus"
    `;
    dataPeriod = `${period.start} through ${period.end} (${ANALYTICS_TIME_ZONE}, inclusive).`;
  }

  const sections = await Promise.all(
    parsed.question.intents.map((intent) =>
      runAssistantIntent(intent, orderFilter),
    ),
  );

  return {
    question: questionText,
    dataPeriod,
    sections,
  };
}

export class UnsupportedAssistantQuestionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsupportedAssistantQuestionError";
  }
}

function parseAdminQuestion(question: string, now: Date): ParseResult {
  const normalized = question.toLowerCase().replace(/[’]/g, "'");
  const dateRangeMatch = normalized.match(
    /\b(\d{4}-\d{2}-\d{2})\s+to\s+(\d{4}-\d{2}-\d{2})\b/,
  );
  const hasThisMonth = /\bthis month\b|\bmonth to date\b/.test(normalized);
  const hasOtherPeriodPhrase =
    /\b(last|past|previous|yesterday|year to date|this year)\b/.test(normalized);
  const hasIsoDate = /\b\d{4}-\d{2}-\d{2}\b/.test(normalized);

  if (hasThisMonth && (dateRangeMatch || hasIsoDate)) {
    return {
      error: "Use either “this month” or one ISO date range, not both.",
    };
  }
  if (hasOtherPeriodPhrase) {
    return {
      error:
        "Use “this month”, an ISO date range like 2026-12-01 to 2026-12-09, or omit the period for all available history.",
    };
  }
  if (hasIsoDate && !dateRangeMatch) {
    return {
      error:
        "Enter an explicit period as two ISO dates, for example 2026-12-01 to 2026-12-09.",
    };
  }
  if (
    dateRangeMatch &&
    (!isValidDateOnly(dateRangeMatch[1]) ||
      !isValidDateOnly(dateRangeMatch[2]) ||
      dateRangeMatch[1] > dateRangeMatch[2])
  ) {
    return { error: "The ISO date range is invalid or reversed." };
  }

  const intents = getQuestionIntents(normalized);
  if (intents.length === 0) {
    return {
      error:
        "I can answer questions about best customers, best-selling products, revenue and order count, or average order value.",
    };
  }

  let period: RequestedPeriod = { kind: "all-time" };
  if (dateRangeMatch) {
    period = {
      kind: "date-range",
      start: dateRangeMatch[1],
      end: dateRangeMatch[2],
    };
  } else if (hasThisMonth) {
    const today = formatDateInTimeZone(now, ANALYTICS_TIME_ZONE);
    period = {
      kind: "date-range",
      start: `${today.slice(0, 7)}-01`,
      end: today,
    };
  }

  return { question: { intents, period } };
}

function getQuestionIntents(question: string): AssistantIntent[] {
  const intents: AssistantIntent[] = [];
  const hasCustomerContext =
    /\bcustomers?\b/.test(question) &&
    /\b(best|top|who|rank|most|highest)\b/.test(question);
  const mentionsSpend = /\b(spend|spent|spending|revenue)\b/.test(question);
  const mentionsOrderCount = /\b(order count|orders|order frequency)\b/.test(question);

  if (hasCustomerContext) {
    if (mentionsSpend) {
      intents.push("customers-by-spend");
    }
    if (mentionsOrderCount) {
      intents.push("customers-by-order-count");
    }
    if (!mentionsSpend && !mentionsOrderCount) {
      intents.push("customers-by-order-count", "customers-by-spend");
    }
  }

  if (
    /\b(best[- ]selling|most[- ]sold|sells? most|sold the most)\b/.test(question) ||
    (/\b(which|what)\b/.test(question) &&
      /\b(items?|products?)\b/.test(question) &&
      /\b(sell|sold|sales)\b/.test(question))
  ) {
    intents.push("best-selling-products");
  }

  if (
    !hasCustomerContext &&
    (/\b(revenue|total sales|sales total)\b/.test(question) ||
      /\b(order count|how many orders|number of orders)\b/.test(question))
  ) {
    intents.push("sales-summary");
  }

  if (/\b(average order value|average value per order|aov)\b/.test(question)) {
    intents.push("average-order-value");
  }

  return [...new Set(intents)];
}

function isValidDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000-")) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

async function runAssistantIntent(
  intent: AssistantIntent,
  orderFilter: Prisma.Sql,
): Promise<AdminAssistantSection> {
  switch (intent) {
    case "customers-by-order-count":
      return getCustomerRanking(orderFilter, "order-count");
    case "customers-by-spend":
      return getCustomerRanking(orderFilter, "spend");
    case "best-selling-products":
      return getBestSellingProducts(orderFilter);
    case "sales-summary":
      return getSalesSummary(orderFilter, false);
    case "average-order-value":
      return getSalesSummary(orderFilter, true);
  }
}

async function getCustomerRanking(
  orderFilter: Prisma.Sql,
  rankBy: "order-count" | "spend",
): Promise<AdminAssistantSection> {
  const orderBy =
    rankBy === "order-count"
      ? Prisma.sql`COUNT(o."orderId") DESC, SUM(o."totalAmount") DESC`
      : Prisma.sql`SUM(o."totalAmount") DESC, COUNT(o."orderId") DESC`;
  const rows = await getPrismaClient().$queryRaw<CustomerRankingRow[]>(Prisma.sql`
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
    ORDER BY ${orderBy}, u."name" ASC, c."userId" ASC
    LIMIT ${RANKING_LIMIT}
  `);
  const byCount = rankBy === "order-count";
  const title = byCount
    ? `Top ${RANKING_LIMIT} customers by order count`
    : `Top ${RANKING_LIMIT} customers by total spend`;
  const figures =
    rows.length > 0
      ? rows.map((row, index) => ({
          label: `${index + 1}. ${row.customerName}`,
          value: `${formatCount(row.orderCount, "order", "orders")}; ${row.totalSpend.toFixed(2)} total spend`,
        }))
      : [{ label: "Qualifying customers", value: "0" }];

  return {
    title,
    answer:
      rows.length > 0
        ? `Ranked ${formatCount(rows.length, "customer", "customers")} by ${byCount ? "non-CANCELLED order count, then total spend" : "total spend, then non-CANCELLED order count"}.`
        : "There are no qualifying customers in this period.",
    calculationBasis: byCount
      ? "Group non-CANCELLED orders by customer; rank by order count descending, then total spend descending. Ties are ordered by customer name and ID."
      : "Group non-CANCELLED orders by customer; rank by sum of order totalAmount descending, then order count descending. Ties are ordered by customer name and ID.",
    figures,
  };
}

async function getBestSellingProducts(
  orderFilter: Prisma.Sql,
): Promise<AdminAssistantSection> {
  const rows = await getPrismaClient().$queryRaw<BestSellingProductRow[]>(
    Prisma.sql`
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
    `,
  );
  const figures =
    rows.length > 0
      ? rows.map((row, index) => ({
          label: `${index + 1}. ${row.productName}`,
          value: `${formatWholeNumber(row.quantitySold)} units sold`,
        }))
      : [{ label: "Qualifying products", value: "0" }];

  return {
    title: `Top ${RANKING_LIMIT} products by quantity sold`,
    answer:
      rows.length > 0
        ? `Ranked ${formatCount(rows.length, "product", "products")} by total units in non-CANCELLED orders.`
        : "There are no qualifying product sales in this period.",
    calculationBasis:
      "Sum OrderItem.quantity for each product across non-CANCELLED orders; rank by quantity descending, then product name and ID. Historical sales for discontinued products are included.",
    figures,
  };
}

async function getSalesSummary(
  orderFilter: Prisma.Sql,
  averageOnly: boolean,
): Promise<AdminAssistantSection> {
  const [aggregate] = await getPrismaClient().$queryRaw<SalesAggregateRow[]>(
    Prisma.sql`
      SELECT
        COUNT(o."orderId")::int AS "orderCount",
        COALESCE(SUM(o."totalAmount"), 0)::numeric AS "totalRevenue"
      FROM "Order" AS o
      WHERE ${orderFilter}
    `,
  );
  if (!aggregate) {
    throw new Error("The assistant sales aggregate query returned no result.");
  }

  const averageOrderValue =
    aggregate.orderCount === 0
      ? new Prisma.Decimal(0)
      : aggregate.totalRevenue.dividedBy(aggregate.orderCount);
  const figures = averageOnly
    ? [
        {
          label: "Average order value",
          value: averageOrderValue.toFixed(2),
        },
        {
          label: "Qualifying order count",
          value: aggregate.orderCount.toLocaleString("en-US"),
        },
        {
          label: "Total revenue",
          value: aggregate.totalRevenue.toFixed(2),
        },
      ]
    : [
        {
          label: "Total revenue",
          value: aggregate.totalRevenue.toFixed(2),
        },
        {
          label: "Order count",
          value: aggregate.orderCount.toLocaleString("en-US"),
        },
      ];

  return {
    title: averageOnly ? "Average order value" : "Revenue and order count",
    answer: averageOnly
      ? `Average order value is ${averageOrderValue.toFixed(2)} across ${formatCount(aggregate.orderCount, "qualifying order", "qualifying orders")}.`
      : `Total revenue is ${aggregate.totalRevenue.toFixed(2)} across ${formatCount(aggregate.orderCount, "qualifying order", "qualifying orders")}.`,
    calculationBasis: averageOnly
      ? "Sum Order.totalAmount for non-CANCELLED orders divided by their count; returns 0 when there are no qualifying orders."
      : "Sum Order.totalAmount and count orders after excluding CANCELLED status.",
    figures,
  };
}

function formatWholeNumber(value: bigint): string {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0) {
    throw new Error("The assistant query returned an unsafe quantity.");
  }
  return number.toLocaleString("en-US");
}

function formatCount(
  count: number,
  singular: string,
  plural: string,
): string {
  const formattedCount = count.toLocaleString("en-US");
  return `${formattedCount} ${count === 1 ? singular : plural}`;
}
