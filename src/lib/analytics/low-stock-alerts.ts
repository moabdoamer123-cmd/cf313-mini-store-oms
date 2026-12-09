import "server-only";
import type { AnalyticsDataRange, LowStockAlert } from "@/lib/analytics/types";
import {
  getAdminDemandForecasts,
  type ProductDemandForecast,
} from "@/lib/analytics/forecasts";
import type { DateOnlyRange } from "@/lib/analytics/date-range";

const ALERT_HORIZON_DAYS = 7 as const;

export interface PrioritizedLowStockAlert {
  readonly productName: string;
  readonly alert: LowStockAlert;
}

export interface AdminLowStockDashboard {
  readonly historyRange: DateOnlyRange;
  readonly dataRange: AnalyticsDataRange;
  readonly generatedAt: Date;
  readonly alerts: readonly PrioritizedLowStockAlert[];
}

export async function getAdminLowStockAlerts(
  now: Date = new Date(),
): Promise<AdminLowStockDashboard> {
  const forecastDashboard = await getAdminDemandForecasts(now);
  const alerts = forecastDashboard.products
    .filter((product) => !product.isDiscontinued)
    .map((product) => toLowStockAlert(product, forecastDashboard.generatedAt))
    .filter((entry): entry is PrioritizedLowStockAlert => entry !== null)
    .sort(
      (left, right) =>
        getDemandShortfall(right.alert) - getDemandShortfall(left.alert) ||
        left.alert.productId.localeCompare(right.alert.productId),
    );

  return {
    historyRange: forecastDashboard.historyRange,
    dataRange: forecastDashboard.dataRange,
    generatedAt: forecastDashboard.generatedAt,
    alerts,
  };
}

function toLowStockAlert(
  product: ProductDemandForecast,
  generatedAt: Date,
): PrioritizedLowStockAlert | null {
  const forecast = product.forecasts.find(
    (candidate) => candidate.horizonDays === ALERT_HORIZON_DAYS,
  );
  if (!forecast) {
    throw new Error(
      `The ${ALERT_HORIZON_DAYS}-day forecast is missing for product ${product.productId}.`,
    );
  }
  if (product.stockQuantity > forecast.forecastQty) {
    return null;
  }

  const suggestedReorderQty = Math.max(
    0,
    2 * forecast.forecastQty - product.stockQuantity,
  );
  if (!Number.isSafeInteger(suggestedReorderQty)) {
    throw new Error(
      `The recommended restock quantity exceeded the safe range for product ${product.productId}.`,
    );
  }

  return {
    productName: product.productName,
    alert: {
      alertId: product.productId,
      productId: product.productId,
      currentQty: product.stockQuantity,
      suggestedReorderQty,
      forecastedDemand: forecast.forecastQty,
      horizonDays: ALERT_HORIZON_DAYS,
      raisedAt: generatedAt,
      dataRange: forecast.dataRange,
      calculationBasis:
        "Alert when current stock is at or below 7-day forecasted demand. " +
        "Recommended restock is max(0, 2 × forecasted demand − current stock); " +
        "forecast uses the prior 28 complete days and excludes CANCELLED orders.",
    },
  };
}

function getDemandShortfall(alert: LowStockAlert): number {
  return alert.forecastedDemand - alert.currentQty;
}
