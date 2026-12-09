"use server";

import { revalidatePath } from "next/cache";
import { OrderStatus } from "@/generated/prisma/client";
import { requireRole } from "@/lib/auth/roles";
import type { AdminFormState } from "@/lib/admin/form-state";
import { getPrismaClient } from "@/lib/prisma";
import { updateAdminOrderStatus } from "@/lib/orders/admin-status";
import { OrderOperationError } from "@/lib/orders/create-order";

interface ProductFields {
  name: string;
  category: string;
  price: string;
  stockQuantity: number;
}

type ProductFieldsResult =
  | { fields: ProductFields }
  | { error: string };

function parseProductFields(formData: FormData): ProductFieldsResult {
  const name = formData.get("name");
  const category = formData.get("category");
  const price = formData.get("price");
  const stockQuantity = formData.get("stockQuantity");

  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof category !== "string" ||
    !category.trim() ||
    typeof price !== "string" ||
    !/^\d{1,8}(?:\.\d{1,2})?$/.test(price) ||
    typeof stockQuantity !== "string" ||
    !/^\d+$/.test(stockQuantity)
  ) {
    return {
      error:
        "Enter a product name, category, price with up to two decimals, and a whole-number stock quantity.",
    };
  }

  const parsedStock = Number(stockQuantity);
  if (!Number.isSafeInteger(parsedStock) || parsedStock > 2_147_483_647) {
    return { error: "Stock quantity must be a non-negative whole number." };
  }

  return {
    fields: {
      name: name.trim(),
      category: category.trim(),
      price,
      stockQuantity: parsedStock,
    },
  };
}

function isOrderStatus(value: string): value is keyof typeof OrderStatus {
  return Object.values(OrderStatus).some((status) => status === value);
}

export async function createProduct(
  _previousState: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireRole("admin");
  const result = parseProductFields(formData);
  if ("error" in result) {
    return result;
  }

  await getPrismaClient().product.create({
    data: { ...result.fields, isDiscontinued: false },
  });
  revalidatePath("/admin/products");
  revalidatePath("/catalog");
  return { message: "Product added." };
}

export async function updateProduct(
  _previousState: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireRole("admin");
  const productId = formData.get("productId");
  if (typeof productId !== "string" || !productId) {
    return { error: "Product identifier is missing." };
  }

  const result = parseProductFields(formData);
  if ("error" in result) {
    return result;
  }

  await getPrismaClient().product.update({
    where: { productId },
    data: result.fields,
  });
  revalidatePath("/admin/products");
  revalidatePath("/catalog");
  revalidatePath(`/catalog/${encodeURIComponent(productId)}`);
  return { message: "Product details updated." };
}

export async function setProductDiscontinued(
  _previousState: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireRole("admin");
  const productId = formData.get("productId");
  const discontinued = formData.get("discontinued");
  if (
    typeof productId !== "string" ||
    !productId ||
    (discontinued !== "true" && discontinued !== "false")
  ) {
    return { error: "Product removal request is invalid." };
  }

  await getPrismaClient().product.update({
    where: { productId },
    data: { isDiscontinued: discontinued === "true" },
  });
  revalidatePath("/admin/products");
  revalidatePath("/catalog");
  revalidatePath(`/catalog/${encodeURIComponent(productId)}`);
  return {
    message:
      discontinued === "true"
        ? "Product removed from the customer catalog."
        : "Product restored to the customer catalog.",
  };
}

export async function updateOrderStatus(
  _previousState: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireRole("admin");
  const orderId = formData.get("orderId");
  const status = formData.get("status");
  if (
    typeof orderId !== "string" ||
    !orderId ||
    typeof status !== "string" ||
    !isOrderStatus(status)
  ) {
    return { error: "Order status update is invalid." };
  }

  try {
    await updateAdminOrderStatus(orderId, status);
  } catch (error) {
    if (error instanceof OrderOperationError) {
      const currentOrder = await getPrismaClient().order.findUnique({
        where: { orderId },
        select: { status: true },
      });
      return {
        error: error.message,
        currentStatus: currentOrder?.status,
      };
    }
    throw error;
  }

  revalidatePath("/admin/orders");
  revalidatePath("/catalog");
  return { message: "Order status updated.", currentStatus: status };
}
