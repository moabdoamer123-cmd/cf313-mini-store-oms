import Link from "next/link";
import type { Metadata } from "next";
import { OrderStatus } from "@/generated/prisma/client";
import { OrderStatusForm } from "@/components/admin/order-status-form";
import { requireRole } from "@/lib/auth/roles";
import { getPrismaClient } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Manage orders | Mini Store",
};

export const instant = false;

export default async function AdminOrdersPage() {
  await requireRole("admin");
  const orders = await getPrismaClient().order.findMany({
    orderBy: { orderDate: "desc" },
    include: {
      customer: {
        include: { user: { select: { name: true, email: true } } },
      },
      items: {
        include: { product: { select: { name: true } } },
        orderBy: { productId: "asc" },
      },
    },
  });
  const statuses = Object.values(OrderStatus);

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-10 text-zinc-950">
      <div className="mx-auto max-w-5xl">
        <Link href="/admin" className="text-sm font-medium text-emerald-800 underline">
          Back to admin portal
        </Link>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">Manage orders</h1>
        <p className="mt-2 text-zinc-600">
          Review incoming orders and update their status.
        </p>

        {orders.length === 0 ? (
          <p className="mt-6 rounded-xl border border-zinc-200 bg-white p-6 text-zinc-600">
            There are no orders yet.
          </p>
        ) : (
          <ul className="mt-6 space-y-4">
            {orders.map((order) => (
              <li
                key={order.orderId}
                className="rounded-xl border border-zinc-200 bg-white p-6"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <h2 className="font-semibold">Order {order.orderId}</h2>
                    <p className="mt-1 text-sm text-zinc-600">
                      {order.customer.user.name} · {order.customer.user.email}
                    </p>
                    <p className="mt-1 text-sm text-zinc-600">
                      {order.orderDate.toLocaleString()}
                    </p>
                  </div>
                  <p className="font-semibold">
                    Total: {order.totalAmount.toFixed(2)}
                  </p>
                </div>
                <ul className="mt-4 divide-y divide-zinc-200 border-y border-zinc-200">
                  {order.items.map((item) => (
                    <li
                      key={`${item.orderId}:${item.productId}`}
                      className="flex justify-between gap-3 py-3 text-sm"
                    >
                      <span>
                        {item.product.name} × {item.quantity}
                      </span>
                      <span>{item.unitPrice.toFixed(2)} each</span>
                    </li>
                  ))}
                </ul>
                <OrderStatusForm
                  orderId={order.orderId}
                  currentStatus={order.status}
                  statuses={statuses}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
