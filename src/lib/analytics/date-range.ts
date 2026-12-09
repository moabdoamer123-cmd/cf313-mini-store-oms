import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { AnalyticsDataRange } from "@/lib/analytics/types";
import { getPrismaClient } from "@/lib/prisma";

export const ANALYTICS_TIME_ZONE = "Africa/Cairo";

export interface DateOnlyRange {
  readonly start: string;
  readonly end: string;
}

interface DateBounds {
  readonly startEpochMs: bigint;
  readonly endExclusiveEpochMs: bigint;
}

export function formatDateInTimeZone(date: Date, timeZone: string): string {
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

export function addDaysToDateOnly(date: string, days: number): string {
  if (!Number.isInteger(days)) {
    throw new Error("The number of calendar days must be an integer.");
  }

  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(0);
  shifted.setUTCFullYear(year, month - 1, day + days);
  return shifted.toISOString().slice(0, 10);
}

export function getPreviousCompleteDaysRange(
  dayCount: number,
  now: Date,
  timeZone: string,
): DateOnlyRange {
  if (!Number.isSafeInteger(dayCount) || dayCount < 1) {
    throw new Error("The history window must contain at least one calendar day.");
  }

  const today = formatDateInTimeZone(now, timeZone);
  return {
    start: addDaysToDateOnly(today, -dayCount),
    end: addDaysToDateOnly(today, -1),
  };
}

export async function getAnalyticsDataRange(
  startDate: string,
  endDate: string,
  timeZone: string,
): Promise<AnalyticsDataRange> {
  const [bounds] = await getPrismaClient().$queryRaw<DateBounds[]>(Prisma.sql`
    SELECT
      (EXTRACT(EPOCH FROM (
        CAST(${startDate} AS date)::timestamp AT TIME ZONE ${timeZone}
      )) * 1000)::bigint AS "startEpochMs",
      (EXTRACT(EPOCH FROM (
        (CAST(${endDate} AS date) + 1)::timestamp AT TIME ZONE ${timeZone}
      )) * 1000)::bigint AS "endExclusiveEpochMs"
  `);

  if (!bounds) {
    throw new Error("The analytics date range could not be calculated.");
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
    throw new Error("The analytics date range returned an invalid timestamp.");
  }

  return {
    start,
    end: new Date(endExclusiveMilliseconds - 1),
  };
}
