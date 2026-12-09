"use client";

import { useActionState } from "react";
import {
  createProduct,
  setProductDiscontinued,
  updateProduct,
} from "@/app/actions/admin";
import { initialAdminFormState } from "@/lib/admin/form-state";

export interface AdminProduct {
  productId: string;
  name: string;
  category: string;
  price: string;
  stockQuantity: number;
  isDiscontinued: boolean;
}

export function ProductEditor({ product }: { product?: AdminProduct }) {
  const action = product ? updateProduct : createProduct;
  const [state, formAction, pending] = useActionState(
    action,
    initialAdminFormState,
  );
  const inputId = product?.productId ?? "new";

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-2">
      {product && (
        <input type="hidden" name="productId" value={product.productId} />
      )}
      <div>
        <label htmlFor={`name-${inputId}`} className="mb-1 block text-sm font-medium">
          Product name
        </label>
        <input
          id={`name-${inputId}`}
          name="name"
          required
          defaultValue={product?.name}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2"
        />
      </div>
      <div>
        <label
          htmlFor={`category-${inputId}`}
          className="mb-1 block text-sm font-medium"
        >
          Category
        </label>
        <input
          id={`category-${inputId}`}
          name="category"
          required
          defaultValue={product?.category}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2"
        />
      </div>
      <div>
        <label htmlFor={`price-${inputId}`} className="mb-1 block text-sm font-medium">
          Price
        </label>
        <input
          id={`price-${inputId}`}
          name="price"
          type="number"
          min="0"
          max="99999999.99"
          step="0.01"
          required
          defaultValue={product?.price}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2"
        />
      </div>
      <div>
        <label
          htmlFor={`stock-${inputId}`}
          className="mb-1 block text-sm font-medium"
        >
          Stock quantity
        </label>
        <input
          id={`stock-${inputId}`}
          name="stockQuantity"
          type="number"
          min="0"
          max="2147483647"
          step="1"
          required
          defaultValue={product?.stockQuantity}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2"
        />
      </div>
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-emerald-800 px-4 py-2.5 font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
        >
          {pending
            ? "Saving..."
            : product
              ? "Save product details"
              : "Add product"}
        </button>
        {state.error && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {state.error}
          </p>
        )}
        {state.message && (
          <p role="status" className="mt-2 text-sm text-emerald-800">
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}

export function ProductDiscontinuationForm({
  productId,
  isDiscontinued,
}: {
  productId: string;
  isDiscontinued: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    setProductDiscontinued,
    initialAdminFormState,
  );

  return (
    <form action={formAction} className="mt-4">
      <input type="hidden" name="productId" value={productId} />
      <input
        type="hidden"
        name="discontinued"
        value={String(!isDiscontinued)}
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium hover:bg-zinc-50 disabled:opacity-60"
      >
        {pending
          ? "Updating..."
          : isDiscontinued
            ? "Restore to catalog"
            : "Discontinue product"}
      </button>
      {state.error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.message && (
        <p role="status" className="mt-2 text-sm text-emerald-800">
          {state.message}
        </p>
      )}
    </form>
  );
}
