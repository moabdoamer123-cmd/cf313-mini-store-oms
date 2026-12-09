"use client";

import { useActionState } from "react";
import { updateOrderStatus } from "@/app/actions/admin";
import { initialAdminFormState } from "@/lib/admin/form-state";
import type { OrderStatus } from "@/generated/prisma/client";

export function OrderStatusForm({
  orderId,
  currentStatus,
  statuses,
}: {
  orderId: string;
  currentStatus: OrderStatus;
  statuses: OrderStatus[];
}) {
  const [state, formAction, pending] = useActionState(
    updateOrderStatus,
    initialAdminFormState,
  );
  const displayedStatus = state.currentStatus ?? currentStatus;

  return (
    <form action={formAction} className="mt-4 flex flex-wrap items-end gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <div>
        <label htmlFor={`status-${orderId}`} className="mb-1 block text-sm font-medium">
          Order status
        </label>
        <select
          id={`status-${orderId}`}
          name="status"
          key={displayedStatus}
          defaultValue={displayedStatus}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2"
        >
          {statuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-emerald-800 px-4 py-2 font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
      >
        {pending ? "Updating..." : "Update status"}
      </button>
      {state.error && (
        <p role="alert" className="w-full text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.message && (
        <p role="status" className="w-full text-sm text-emerald-800">
          {state.message}
        </p>
      )}
    </form>
  );
}
