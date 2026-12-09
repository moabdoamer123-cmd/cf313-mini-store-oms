"use server";

import { answerAdminQuestion, UnsupportedAssistantQuestionError } from "@/lib/analytics/assistant";
import type { AssistantFormState } from "@/lib/analytics/assistant-form-state";
import { requireRole } from "@/lib/auth/roles";

export async function askAdminAssistant(
  _previousState: AssistantFormState,
  formData: FormData,
): Promise<AssistantFormState> {
  await requireRole("admin");
  const value = formData.get("question");
  const question = typeof value === "string" ? value.trim() : "";

  if (!question) {
    return { error: "Enter a business question." };
  }
  if (question.length > 500) {
    return { error: "Keep the question to 500 characters or fewer." };
  }

  try {
    return { result: await answerAdminQuestion(question) };
  } catch (error) {
    if (error instanceof UnsupportedAssistantQuestionError) {
      return { error: error.message };
    }
    throw error;
  }
}
