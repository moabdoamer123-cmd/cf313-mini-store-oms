"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getPrismaClient } from "@/lib/prisma";
import type { CartLine, CartProduct } from "@/lib/cart/cart-types";
import {
  cancelCustomerOrder,
  createCustomerOrder,
  OrderOperationError,
} from "@/lib/orders/create-order";
import type { OrderFormState } from "@/lib/orders/form-state";
import { requireRole } from "@/lib/auth/roles";

function parseCart(value: FormDataEntryValue | null): CartLine[] | null {
  if (typeof value !== "string") {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }

  if (!Array.isArray(parsed)) {
    return null;
  }

  const parsedLines: unknown[] = parsed;
  const lines: CartLine[] = [];
  const productIds = new Set<string>();

  for (const item of parsedLines) {
    if (
      typeof item !== "object" ||
      item === null ||
      !("productId" in item) ||
      typeof item.productId !== "string" ||
      !item.productId ||
      !("quantity" in item) ||
      typeof item.quantity !== "number" ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      productIds.has(item.productId)
    ) {
      return null;
    }

    productIds.add(item.productId);
    lines.push({ productId: item.productId, quantity: item.quantity });
  }

  return lines;
}

export async function getCartProducts(
  productIds: string[],
): Promise<CartProduct[]> {
  if (
    !Array.isArray(productIds) ||
    productIds.some((productId) => typeof productId !== "string" || !productId)
  ) {
    throw new Error("Invalid product identifiers in cart request.");
  }

  if (productIds.length === 0) {
    return [];
  }

  const products = await getPrismaClient().product.findMany({
    where: {
      productId: { in: [...new Set(productIds)] },
      isDiscontinued: false,
    },
    select: {
      productId: true,
      name: true,
      price: true,
      stockQuantity: true,
    },
    orderBy: { name: "asc" },
  });

  return products.map((product) => ({
    ...product,
    price: product.price.toFixed(2),
  }));
}

export async function placeOrder(
  _previousState: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const session = await requireRole("customer");
  const lines = parseCart(formData.get("items"));
  if (!lines || lines.length === 0) {
    return { error: "Your cart is invalid or empty. Review it and try again." };
  }

  try {
    const order = await createCustomerOrder(session.userId, lines);
    revalidatePath("/catalog");
    return { orderId: order.orderId };
  } catch (error) {
    if (error instanceof OrderOperationError) {
      return { error: error.message };
    }
    throw error;
  }
}

export async function cancelOrder(
  _previousState: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  const session = await requireRole("customer");
  const orderId = formData.get("orderId");
  if (typeof orderId !== "string" || !orderId) {
    return { error: "Order identifier is missing." };
  }

  try {
    await cancelCustomerOrder(session.userId, orderId);
  } catch (error) {
    if (error instanceof OrderOperationError) {
      return { error: error.message };
    }
    throw error;
  }

  revalidatePath("/catalog");
  revalidatePath(`/customer/orders/${encodeURIComponent(orderId)}`);
  redirect(`/customer/orders/${encodeURIComponent(orderId)}`);
}
