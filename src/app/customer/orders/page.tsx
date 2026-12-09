import Link from "next/link";
import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/roles";
import { getPrismaClient } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Order history | Mini Store",
};

export const instant = false;

export default async function CustomerOrderHistoryPage() {
  const session = await requireRole("customer");
  const orders = await getPrismaClient().order.findMany({
    where: { customerId: session.userId },
    orderBy: { orderDate: "desc" },
    include: {
      items: {
        include: { product: { select: { name: true } } },
        orderBy: { productId: "asc" },
      },
    },
  });

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-10 text-zinc-950">
      <div className="mx-auto max-w-4xl">
        <Link href="/customer" className="text-sm font-medium text-emerald-800 underline">
          Back to customer portal
        </Link>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">Order history</h1>
        {orders.length === 0 ? (
          <p className="mt-6 rounded-xl border border-zinc-200 bg-white p-6 text-zinc-600">
            You have not placed any orders yet.
          </p>
        ) : (
          <ul className="mt-6 space-y-4">
            {orders.map((order) => (
              <li
                key={order.orderId}
                className="rounded-xl border border-zinc-200 bg-white p-6"
              >
                <Link
                  href={`/customer/orders/${encodeURIComponent(order.orderId)}`}
                  className="font-semibold text-emerald-800 underline"
                >
                  Order {order.orderId}
                </Link>
                <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-zinc-500">Order date</dt>
                    <dd className="mt-1">{order.orderDate.toLocaleString()}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Status</dt>
                    <dd className="mt-1 font-medium">{order.status}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Total</dt>
                    <dd className="mt-1 font-medium">{order.totalAmount.toFixed(2)}</dd>
                  </div>
                </dl>
                <ul className="mt-4 list-inside list-disc text-sm text-zinc-700">
                  {order.items.map((item) => (
                    <li key={`${item.orderId}:${item.productId}`}>
                      {item.product.name} × {item.quantity}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
