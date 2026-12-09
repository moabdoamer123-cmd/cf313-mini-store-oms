import type { Metadata } from "next";
import { CartContents } from "@/components/cart/cart-contents";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Shopping cart | Mini Store",
};

export const instant = false;

export default async function CartPage() {
  const session = await getSession();

  return <CartContents accountRole={session?.role ?? null} />;
}
