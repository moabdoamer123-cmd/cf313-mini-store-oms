"use client";

import Link from "next/link";
import { useState } from "react";
import { readCart, writeCart } from "@/lib/cart/cart-storage";

export function AddToCart({
  productId,
  productName,
  stockQuantity,
}: {
  productId: string;
  productName: string;
  stockQuantity: number;
}) {
  const [quantity, setQuantity] = useState("1");
  const [message, setMessage] = useState("");

  function addToCart() {
    const requestedQuantity = Number(quantity);
    if (
      !Number.isSafeInteger(requestedQuantity) ||
      requestedQuantity < 1 ||
      requestedQuantity > stockQuantity
    ) {
      setMessage("Enter a quantity within the currently available stock.");
      return;
    }

    try {
      const cart = readCart();
      const existing = cart.find((line) => line.productId === productId);
      const totalQuantity = (existing?.quantity ?? 0) + requestedQuantity;
      if (totalQuantity > stockQuantity) {
        setMessage("Your cart quantity would exceed the currently available stock.");
        return;
      }

      const nextCart = existing
        ? cart.map((line) =>
            line.productId === productId
              ? { ...line, quantity: totalQuantity }
              : line,
          )
        : [...cart, { productId, quantity: requestedQuantity }];
      writeCart(nextCart);
      setMessage(`${requestedQuantity} × ${productName} added to your cart.`);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "The cart could not be updated.",
      );
    }
  }

  return (
    <div className="mt-8">
      {stockQuantity > 0 ? (
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="cart-quantity" className="mb-2 block text-sm font-medium">
              Quantity
            </label>
            <input
              id="cart-quantity"
              type="number"
              min={1}
              max={stockQuantity}
              value={quantity}
              onChange={(event) => setQuantity(event.currentTarget.value)}
              className="w-28 rounded-lg border border-zinc-300 px-3 py-2.5"
            />
          </div>
          <button
            type="button"
            onClick={addToCart}
            className="rounded-lg bg-emerald-800 px-5 py-2.5 font-medium text-white hover:bg-emerald-900"
          >
            Add to cart
          </button>
        </div>
      ) : (
        <p className="text-sm font-medium text-red-700">This product is out of stock.</p>
      )}
      {message && (
        <p className="mt-3 text-sm text-zinc-700" role="status">
          {message}
        </p>
      )}
      <Link href="/cart" className="mt-4 inline-block text-sm font-medium text-emerald-800 underline">
        View cart
      </Link>
    </div>
  );
}
