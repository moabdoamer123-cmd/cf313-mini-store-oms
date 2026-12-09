import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { CartLine } from "@/lib/cart/cart-types";
import { getPrismaClient } from "@/lib/prisma";

export class OrderOperationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrderOperationError";
  }
}

export async function createCustomerOrder(customerId: string, lines: CartLine[]) {
  if (
    lines.length === 0 ||
    lines.some(
      (line) =>
        !line.productId ||
        !Number.isSafeInteger(line.quantity) ||
        line.quantity < 1,
    ) ||
    new Set(lines.map((line) => line.productId)).size !== lines.length
  ) {
    throw new OrderOperationError("Your cart is invalid. Review it and try again.");
  }

  const sortedLines = [...lines].sort((a, b) =>
    a.productId.localeCompare(b.productId),
  );

  return getPrismaClient().$transaction(async (transaction) => {
    let totalAmount = new Prisma.Decimal(0);
    const orderItems: Array<{
      productId: string;
      quantity: number;
      unitPrice: Prisma.Decimal;
    }> = [];

    for (const line of sortedLines) {
      const [product] = await transaction.product.updateManyAndReturn({
        where: {
          productId: line.productId,
          isDiscontinued: false,
          stockQuantity: { gte: line.quantity },
        },
        data: { stockQuantity: { decrement: line.quantity } },
        select: { productId: true, price: true },
      });

      if (!product) {
        throw new OrderOperationError(
          "An item is unavailable or there is not enough stock to complete this order.",
        );
      }

      totalAmount = totalAmount.plus(product.price.mul(line.quantity));
      orderItems.push({
        productId: product.productId,
        quantity: line.quantity,
        unitPrice: product.price,
      });
    }

    return transaction.order.create({
      data: {
        customerId,
        status: "PENDING",
        totalAmount,
        items: { create: orderItems },
      },
      select: { orderId: true },
    });
  });
}

export async function cancelCustomerOrder(
  customerId: string,
  orderId: string,
): Promise<void> {
  await getPrismaClient().$transaction(async (transaction) => {
    const order = await transaction.order.findFirst({
      where: { orderId, customerId },
      include: { items: { select: { productId: true, quantity: true } } },
    });

    if (!order) {
      throw new OrderOperationError(
        "Order not found or does not belong to your account.",
      );
    }
    if (order.status !== "PENDING") {
      throw new OrderOperationError("Only pending orders can be cancelled.");
    }

    const updated = await transaction.order.updateMany({
      where: { orderId, customerId, status: "PENDING" },
      data: { status: "CANCELLED" },
    });
    if (updated.count !== 1) {
      throw new OrderOperationError(
        "The order changed before cancellation. Refresh and try again.",
      );
    }

    for (const item of order.items) {
      await transaction.product.update({
        where: { productId: item.productId },
        data: { stockQuantity: { increment: item.quantity } },
      });
    }
  });
}
