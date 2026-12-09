import "server-only";
import type { OrderStatus } from "@/generated/prisma/client";
import { OrderOperationError } from "@/lib/orders/create-order";
import { getPrismaClient } from "@/lib/prisma";

export async function updateAdminOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
): Promise<void> {
  await getPrismaClient().$transaction(async (transaction) => {
    const order = await transaction.order.findUnique({
      where: { orderId },
      include: {
        items: {
          select: { productId: true, quantity: true },
          orderBy: { productId: "asc" },
        },
      },
    });

    if (!order) {
      throw new OrderOperationError("Order not found.");
    }
    if (order.status === nextStatus) {
      return;
    }

    const changed = await transaction.order.updateMany({
      where: { orderId, status: order.status },
      data: { status: nextStatus },
    });
    if (changed.count !== 1) {
      throw new OrderOperationError(
        "The order changed before this update. Refresh and try again.",
      );
    }

    if (order.status === "CANCELLED" && nextStatus !== "CANCELLED") {
      for (const item of order.items) {
        const [product] = await transaction.product.updateManyAndReturn({
          where: {
            productId: item.productId,
            stockQuantity: { gte: item.quantity },
          },
          data: { stockQuantity: { decrement: item.quantity } },
          select: { productId: true },
        });

        if (!product) {
          throw new OrderOperationError(
            "There is not enough stock to move this cancelled order back to an active status.",
          );
        }
      }
    } else if (order.status !== "CANCELLED" && nextStatus === "CANCELLED") {
      for (const item of order.items) {
        await transaction.product.update({
          where: { productId: item.productId },
          data: { stockQuantity: { increment: item.quantity } },
        });
      }
    }
  });
}
