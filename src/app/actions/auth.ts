"use server";

import { Prisma } from "@/generated/prisma/client";
import { redirect } from "next/navigation";
import type { AuthFormState } from "@/lib/auth/form-state";
import { getRoleHome } from "@/lib/auth/roles";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, getSessionKey, type UserRole, clearSession } from "@/lib/auth/session";
import { getPrismaClient } from "@/lib/prisma";

function getString(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function registerCustomer(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = getString(formData, "name").trim();
  const email = getString(formData, "email").trim().toLowerCase();
  const password = getString(formData, "password");
  const phone = getString(formData, "phone").trim();
  const shippingAddress = getString(formData, "shippingAddress").trim();

  if (!name || !email || !password || !phone || !shippingAddress) {
    return { error: "Complete every field to create an account." };
  }
  if (!validEmail(email)) {
    return { error: "Enter a valid email address." };
  }

  getSessionKey();
  const passwordHash = await hashPassword(password);
  let userId: string;

  try {
    const user = await getPrismaClient().user.create({
      data: {
        name,
        email,
        password: passwordHash,
        customer: {
          create: { phone, shippingAddress },
        },
      },
      select: { userId: true },
    });
    userId = user.userId;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "An account with this email already exists." };
    }
    throw error;
  }

  await createSession(userId, "customer");
  redirect("/customer");
}

export async function login(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = getString(formData, "email").trim().toLowerCase();
  const password = getString(formData, "password");

  if (!email || !password || !validEmail(email)) {
    return { error: "Enter a valid email address and password." };
  }

  getSessionKey();
  const user = await getPrismaClient().user.findUnique({
    where: { email },
    include: { customer: true, admin: true },
  });

  if (!user) {
    return { error: "Email or password is incorrect." };
  }
  if (Boolean(user.customer) === Boolean(user.admin)) {
    throw new Error(`User ${user.userId} must belong to exactly one role.`);
  }
  if (!(await verifyPassword(password, user.password))) {
    return { error: "Email or password is incorrect." };
  }

  const role: UserRole = user.admin ? "admin" : "customer";
  await createSession(user.userId, role);
  redirect(getRoleHome(role));
}

export async function logout() {
  await clearSession();
  redirect("/login");
}
