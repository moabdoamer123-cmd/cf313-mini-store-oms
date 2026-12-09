"use client";

import { useActionState } from "react";
import { registerCustomer } from "@/app/actions/auth";
import { initialAuthFormState } from "@/lib/auth/form-state";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(
    registerCustomer,
    initialAuthFormState,
  );

  return (
    <form action={formAction} className="mt-8 space-y-5">
      <div>
        <label htmlFor="name" className="mb-2 block text-sm font-medium">
          Full name
        </label>
        <input
          id="name"
          name="name"
          autoComplete="name"
          required
          className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
        />
      </div>
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-medium">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-medium">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
        />
      </div>
      <div>
        <label htmlFor="phone" className="mb-2 block text-sm font-medium">
          Phone number
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          required
          className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
        />
      </div>
      <div>
        <label htmlFor="shippingAddress" className="mb-2 block text-sm font-medium">
          Shipping address
        </label>
        <textarea
          id="shippingAddress"
          name="shippingAddress"
          autoComplete="street-address"
          required
          rows={3}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
        />
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-emerald-800 px-4 py-3 font-medium text-white hover:bg-emerald-900 disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}
