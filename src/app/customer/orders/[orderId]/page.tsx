import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CancelOrderForm } from "@/components/orders/cancel-order-form";
import { requireRole } from "@/lib/auth/roles";
import { getPrismaClient } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Order details | Mini Store",
};

export const instant = false;

export default async function CustomerOrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const session = await requireRole("customer");
  const { orderId } = await params;
  const order = await getPrismaClient().order.findFirst({
    where: { orderId, customerId: session.userId },
    include: {
      items: {
        include: { product: { select: { name: true } } },
        orderBy: { productId: "asc" },
      },
    },
  });

  if (!order) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-10 text-zinc-950">
      <div className="mx-auto max-w-3xl">
        <Link href="/catalog" className="text-sm font-medium text-emerald-800 underline">
          Continue shopping
        </Link>
        <section className="mt-6 rounded-2xl bg-white p-8 shadow-sm sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
            Order confirmation
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            Order {order.orderId}
          </h1>
          <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-zinc-500">Order date</dt>
              <dd className="mt-1 font-medium">{order.orderDate.toLocaleString()}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Status</dt>
              <dd className="mt-1 font-medium">{order.status}</dd>
            </div>
          </dl>

          <ul className="mt-7 divide-y divide-zinc-200 border-y border-zinc-200">
            {order.items.map((item) => (
              <li
                key={`${item.orderId}:${item.productId}`}
                className="flex flex-wrap justify-between gap-2 py-4"
              >
                <span>
                  {item.product.name} × {item.quantity}
                </span>
                <span>{item.unitPrice.toFixed(2)} each</span>
              </li>
            ))}
          </ul>

          <p className="mt-5 text-lg font-semibold">
            Total: {order.totalAmount.toFixed(2)}
          </p>
          {order.status === "PENDING" && <CancelOrderForm orderId={order.orderId} />}
        </section>
      </div>
    </main>
  );
}
