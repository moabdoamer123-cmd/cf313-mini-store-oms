export interface AnalyticsDataRange {
  readonly start: Date;
  readonly end: Date;
}

export interface KPI {
  readonly kpiName: string;
  readonly value: number;
  readonly computedAt: Date;
  readonly sourceQuery: string;
  readonly dataRange: AnalyticsDataRange;
  readonly calculationBasis: string;
}

export interface DemandForecast {
  readonly forecastId: string;
  readonly productId: string;
  readonly horizonDays: 7 | 30;
  readonly forecastQty: number;
  readonly method: string;
  readonly generatedAt: Date;
  readonly dataRange: AnalyticsDataRange;
  readonly calculationBasis: string;
}

export interface LowStockAlert {
  readonly alertId: string;
  readonly productId: string;
  readonly currentQty: number;
  readonly suggestedReorderQty: number;
  readonly forecastedDemand: number;
  readonly horizonDays: 7 | 30;
  readonly raisedAt: Date;
  readonly dataRange: AnalyticsDataRange;
  readonly calculationBasis: string;
}

export interface Recommendation {
  readonly productId: string;
  readonly score: number;
  readonly generatedAt: Date;
  readonly dataRange: AnalyticsDataRange;
  readonly calculationBasis: string;
}
