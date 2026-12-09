import type { AdminAssistantResult } from "@/lib/analytics/assistant";

export interface AssistantFormState {
  readonly error?: string;
  readonly result?: AdminAssistantResult;
}

export const initialAssistantFormState: AssistantFormState = {};
