"use client";

import { useActionState } from "react";
import { askAdminAssistant } from "@/app/actions/assistant";
import {
  initialAssistantFormState,
} from "@/lib/analytics/assistant-form-state";

export function AssistantForm() {
  const [state, formAction, pending] = useActionState(
    askAdminAssistant,
    initialAssistantFormState,
  );

  return (
    <div>
      <form action={formAction} className="rounded-xl border border-zinc-200 bg-white p-6">
        <label htmlFor="assistant-question" className="block text-sm font-medium">
          Business question
        </label>
        <textarea
          id="assistant-question"
          name="question"
          required
          rows={3}
          maxLength={500}
          placeholder="Who are my best customers this month?"
          className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2.5"
        />
        <p className="mt-2 text-sm text-zinc-600">
          Try: “Which item sells most?”, “Revenue and order count 2026-12-01 to
          2026-12-09”, or “Average order value this month”.
        </p>
        <button
          type="submit"
          disabled={pending}
          className="mt-4 rounded-lg bg-emerald-800 px-5 py-3 font-medium text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Querying store data..." : "Ask"}
        </button>
        {state.error ? (
          <p role="alert" className="mt-4 text-sm text-red-700">
            {state.error}
          </p>
        ) : null}
      </form>

      {state.result ? (
        <section
          aria-live="polite"
          className="mt-6 rounded-xl border border-zinc-200 bg-white p-6"
        >
          <h2 className="text-xl font-semibold">Answer</h2>
          <p className="mt-2 text-sm text-zinc-600">
            Question: {state.result.question}
          </p>
          <p className="mt-2 font-medium">
            Data period: {state.result.dataPeriod}
          </p>
          <div className="mt-5 space-y-5">
            {state.result.sections.map((section) => (
              <article
                key={section.title}
                className="border-t border-zinc-200 pt-4"
              >
                <h3 className="font-semibold">{section.title}</h3>
                <p className="mt-1 text-sm">{section.answer}</p>
                <dl className="mt-3 divide-y divide-zinc-100">
                  {section.figures.map((figure) => (
                    <div
                      key={figure.label}
                      className="grid gap-1 py-2 text-sm sm:grid-cols-[minmax(0,1fr)_auto]"
                    >
                      <dt className="text-zinc-600">{figure.label}</dt>
                      <dd className="font-medium">{figure.value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 text-xs text-zinc-600">
                  Calculation basis: {section.calculationBasis}
                </p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
