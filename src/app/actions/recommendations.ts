"use server";

import { getProductRecommendations } from "@/lib/analytics/recommendations";
import { getSession } from "@/lib/auth/session";
import type { ProductRecommendationResults } from "@/lib/analytics/recommendations";

export async function getRecommendationsForCart(
  productIds: string[],
): Promise<ProductRecommendationResults> {
  if (
    !Array.isArray(productIds) ||
    productIds.some((productId) => typeof productId !== "string" || !productId)
  ) {
    throw new Error("Invalid product identifiers in recommendation request.");
  }

  const session = await getSession();
  const customerId = session?.role === "customer" ? session.userId : null;
  return getProductRecommendations(productIds, customerId);
}
