import type { CartLine } from "./cart-types";

const CART_STORAGE_KEY = "mini-store-cart";

export function readCart(): CartLine[] {
  const savedCart = localStorage.getItem(CART_STORAGE_KEY);
  if (!savedCart) {
    return [];
  }

  let parsedCart: unknown;
  try {
    parsedCart = JSON.parse(savedCart);
  } catch {
    throw new Error("Saved cart data is invalid. Remove it before continuing.");
  }

  if (!Array.isArray(parsedCart)) {
    throw new Error("Saved cart data is invalid. Remove it before continuing.");
  }

  const parsedLines: unknown[] = parsedCart;
  const productIds = new Set<string>();
  const lines: CartLine[] = [];

  for (const item of parsedLines) {
    if (
      typeof item !== "object" ||
      item === null ||
      !("productId" in item) ||
      typeof item.productId !== "string" ||
      !("quantity" in item) ||
      typeof item.quantity !== "number" ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      productIds.has(item.productId)
    ) {
      throw new Error("Saved cart data is invalid. Remove it before continuing.");
    }

    productIds.add(item.productId);
    lines.push({ productId: item.productId, quantity: item.quantity });
  }

  return lines;
}

export function writeCart(lines: CartLine[]): void {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(lines));
}
