import type { OrderStatus } from "@/generated/prisma/client";

export interface AdminFormState {
  error?: string;
  message?: string;
  currentStatus?: OrderStatus;
}

export const initialAdminFormState: AdminFormState = {};
