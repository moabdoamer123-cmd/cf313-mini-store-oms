"use client";

import { useActionState } from "react";
import { cancelOrder } from "@/app/actions/orders";
import { initialOrderFormState } from "@/lib/orders/form-state";

export function CancelOrderForm({ orderId }: { orderId: string }) {
  const [state, formAction, pending] = useActionState(
    cancelOrder,
    initialOrderFormState,
  );

  return (
    <div className="mt-6">
      <form action={formAction}>
        <input type="hidden" name="orderId" value={orderId} />
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg border border-red-300 px-4 py-2.5 font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
        >
          {pending ? "Cancelling..." : "Cancel pending order"}
        </button>
      </form>
      {state.error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
    </div>
  );
}
