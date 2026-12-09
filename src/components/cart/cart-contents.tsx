"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useMemo, useState } from "react";
import { getCartProducts, placeOrder } from "@/app/actions/orders";
import { getRecommendationsForCart } from "@/app/actions/recommendations";
import { initialOrderFormState } from "@/lib/orders/form-state";
import { readCart, writeCart } from "@/lib/cart/cart-storage";
import type { CartLine, CartProduct } from "@/lib/cart/cart-types";
import type { UserRole } from "@/lib/auth/session";
import type { ProductRecommendationResults } from "@/lib/analytics/recommendations";
import { RecommendationList } from "@/components/recommendations/recommendation-list";

function priceToCents(price: string): string {
  const match = /^(\d+)\.(\d{2})$/.exec(price);
  if (!match) {
    throw new Error("A product has an invalid price.");
  }
  return `${match[1]}${match[2]}`.replace(/^0+(?=\d)/, "");
}

function addIntegerStrings(left: string, right: string): string {
  let carry = 0;
  let result = "";
  let leftIndex = left.length - 1;
  let rightIndex = right.length - 1;

  while (leftIndex >= 0 || rightIndex >= 0 || carry > 0) {
    const leftDigit = leftIndex >= 0 ? Number(left[leftIndex]) : 0;
    const rightDigit = rightIndex >= 0 ? Number(right[rightIndex]) : 0;
    const sum = leftDigit + rightDigit + carry;
    result = `${sum % 10}${result}`;
    carry = Math.floor(sum / 10);
    leftIndex -= 1;
    rightIndex -= 1;
  }

  return result.replace(/^0+(?=\d)/, "");
}

function multiplyIntegerString(value: string, multiplier: number): string {
  let carry = 0;
  let result = "";

  for (let index = value.length - 1; index >= 0; index -= 1) {
    const product = Number(value[index]) * multiplier + carry;
    result = `${product % 10}${result}`;
    carry = Math.floor(product / 10);
  }

  while (carry > 0) {
    result = `${carry % 10}${result}`;
    carry = Math.floor(carry / 10);
  }

  return result.replace(/^0+(?=\d)/, "");
}

function formatPrice(cents: string): string {
  const padded = cents.padStart(3, "0");
  return `${padded.slice(0, -2)}.${padded.slice(-2)}`;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "The cart could not be loaded.";
}

export function CartContents({ accountRole }: { accountRole: UserRole | null }) {
  const router = useRouter();
  const [cart, setCart] = useState<CartLine[]>([]);
  const [products, setProducts] = useState<CartProduct[]>([]);
  const [cartError, setCartError] = useState("");
  const [ready, setReady] = useState(false);
  const [recommendationResult, setRecommendationResult] =
    useState<{ key: string; result: ProductRecommendationResults } | null>(null);
  const [recommendationError, setRecommendationError] = useState<{
    key: string;
    message: string;
  } | null>(null);
  const recommendationKey = JSON.stringify(cart.map((line) => line.productId));
  const [orderState, orderAction, pending] = useActionState(
    placeOrder,
    initialOrderFormState,
  );

  useEffect(() => {
    const orderId = orderState.orderId;
    if (!orderId) {
      return;
    }

    let active = true;
    void Promise.resolve()
      .then(() => {
        writeCart([]);
        if (active) {
          setCart([]);
          setCartError("");
          router.replace(`/customer/orders/${encodeURIComponent(orderId)}`);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setCartError(
            `Order placed, but the saved cart could not be cleared: ${errorText(error)}`,
          );
        }
      });

    return () => {
      active = false;
    };
  }, [orderState.orderId, router]);

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(() => readCart())
      .then(async (initialCart) => {
        if (!active) {
          return;
        }
        setCart(initialCart);

        if (initialCart.length > 0) {
          const currentProducts = await getCartProducts(
            initialCart.map((line) => line.productId),
          );
          if (active) {
            setProducts(currentProducts);
          }
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setCartError(errorText(error));
        }
      })
      .finally(() => {
        if (active) {
          setReady(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) {
      return;
    }

    let active = true;
    void getRecommendationsForCart(cart.map((line) => line.productId))
      .then((result) => {
        if (active) {
          setRecommendationResult({ key: recommendationKey, result });
          setRecommendationError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setRecommendationError({
            key: recommendationKey,
            message:
              error instanceof Error
                ? error.message
                : "Product recommendations could not be loaded.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [cart, recommendationKey, ready]);

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.productId, product])),
    [products],
  );
  const totalCents = cart.reduce((total, line) => {
    const product = productsById.get(line.productId);
    return product
      ? addIntegerStrings(
          total,
          multiplyIntegerString(priceToCents(product.price), line.quantity),
        )
      : total;
  }, "0");
  const hasCurrentStock = cart.every((line) => {
    const product = productsById.get(line.productId);
    return product && product.stockQuantity >= line.quantity;
  });
  const canPlaceOrder =
    accountRole === "customer" &&
    cart.length > 0 &&
    products.length === cart.length &&
    hasCurrentStock &&
    !cartError &&
    !orderState.orderId;
  const currentRecommendationResult =
    recommendationResult?.key === recommendationKey
      ? recommendationResult.result
      : null;
  const currentRecommendationError =
    recommendationError?.key === recommendationKey
      ? recommendationError.message
      : null;
  const recommendationLoading =
    ready && !currentRecommendationResult && !currentRecommendationError;

  function saveCart(nextCart: CartLine[]) {
    try {
      writeCart(nextCart);
      setCart(nextCart);
      setCartError("");
    } catch (error) {
      setCartError(errorText(error));
    }
  }

  function updateQuantity(productId: string, quantity: number) {
    const product = productsById.get(productId);
    if (
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      !product ||
      quantity > product.stockQuantity
    ) {
      setCartError("Choose a quantity within the currently available stock.");
      return;
    }
    saveCart(
      cart.map((line) =>
        line.productId === productId ? { ...line, quantity } : line,
      ),
    );
  }

  function removeProduct(productId: string) {
    saveCart(cart.filter((line) => line.productId !== productId));
  }

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-10 text-zinc-950">
      <div className="mx-auto max-w-4xl">
        <Link href="/catalog" className="text-sm font-medium text-emerald-800 underline">
          Back to catalog
        </Link>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">Shopping cart</h1>

        {!ready ? (
          <p className="mt-6 text-zinc-600">Loading current product details...</p>
        ) : cart.length === 0 ? (
          <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-6 text-zinc-600">
            {cartError ? (
              <>
                <p role="alert" className="text-red-700">
                  {cartError}
                </p>
                <button
                  type="button"
                  onClick={() => saveCart([])}
                  className="mt-3 font-medium text-emerald-800 underline"
                >
                  Clear saved cart
                </button>
              </>
            ) : (
              <>
                <p>Your cart is empty.</p>
                <Link
                  href="/catalog"
                  className="mt-2 inline-block font-medium text-emerald-800 underline"
                >
                  Browse products
                </Link>
              </>
            )}
          </div>
        ) : (
          <>
            <ul className="mt-6 space-y-3">
              {cart.map((line) => {
                const product = productsById.get(line.productId);
                return (
                  <li
                    key={line.productId}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-5"
                  >
                    <div className="min-w-52">
                      {product ? (
                        <>
                          <Link
                            href={`/catalog/${encodeURIComponent(product.productId)}`}
                            className="font-semibold hover:text-emerald-800"
                          >
                            {product.name}
                          </Link>
                          <p className="mt-1 text-sm text-zinc-600">
                            Price: {product.price} · {product.stockQuantity} currently in stock
                          </p>
                        </>
                      ) : (
                        <p className="font-medium text-red-700">
                          This product is no longer available.
                        </p>
                      )}
                    </div>
                    <div className="flex items-end gap-3">
                      {product && (
                        <div>
                          <label
                            htmlFor={`quantity-${line.productId}`}
                            className="mb-2 block text-sm font-medium"
                          >
                            Quantity
                          </label>
                          <input
                            id={`quantity-${line.productId}`}
                            type="number"
                            min={1}
                            max={product.stockQuantity}
                            value={line.quantity}
                            onChange={(event) =>
                              updateQuantity(
                                line.productId,
                                Number(event.currentTarget.value),
                              )
                            }
                            className="w-24 rounded-lg border border-zinc-300 px-3 py-2"
                          />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeProduct(line.productId)}
                        className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-50"
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-5">
              <p className="text-lg font-semibold">
                Total:{" "}
                {products.length === cart.length
                  ? formatPrice(totalCents)
                  : "Unavailable"}
              </p>
              {cartError && (
                <p className="mt-3 text-sm text-red-700" role="alert">
                  {cartError}
                </p>
              )}
              {orderState.error && (
                <p className="mt-3 text-sm text-red-700" role="alert">
                  {orderState.error}
                </p>
              )}
              {orderState.orderId && (
                <p className="mt-3 text-sm text-emerald-800" role="status">
                  Order placed.{" "}
                  <Link
                    href={`/customer/orders/${encodeURIComponent(orderState.orderId)}`}
                    className="font-medium underline"
                  >
                    View order
                  </Link>
                </p>
              )}
              {accountRole === "customer" ? (
                <form action={orderAction} className="mt-5">
                  <input
                    type="hidden"
                    name="items"
                    value={JSON.stringify(cart)}
                  />
                  <button
                    type="submit"
                    disabled={!canPlaceOrder || pending}
                    className="rounded-lg bg-emerald-800 px-5 py-3 font-medium text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {pending ? "Placing order..." : "Place order"}
                  </button>
                </form>
              ) : accountRole === "admin" ? (
                <p className="mt-4 text-sm text-zinc-600">
                  Sign in with a customer account to place an order.
                </p>
              ) : (
                <p className="mt-4 text-sm text-zinc-600">
                  <Link href="/login" className="font-medium text-emerald-800 underline">
                    Sign in as a customer
                  </Link>{" "}
                  to place this order.
                </p>
              )}
              {!hasCurrentStock && (
                <p className="mt-3 text-sm text-red-700" role="status">
                  Update or remove items that exceed current stock before checkout.
                </p>
              )}
            </div>
          </>
        )}

        {recommendationLoading ? (
          <section
            aria-label="Recommended products"
            className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6"
          >
            <h2 className="text-xl font-semibold">Recommended products</h2>
            <p className="mt-3 text-sm text-zinc-600">
              Loading product recommendations...
            </p>
          </section>
        ) : currentRecommendationError ? (
          <p role="alert" className="mt-8 text-sm text-red-700">
            {currentRecommendationError}
          </p>
        ) : currentRecommendationResult ? (
          <RecommendationList result={currentRecommendationResult} />
        ) : null}
      </div>
    </main>
  );
}
