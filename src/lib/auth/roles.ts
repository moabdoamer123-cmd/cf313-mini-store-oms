import { redirect } from "next/navigation";
import { getSession, type AuthSession, type UserRole } from "./session";

export function getRoleHome(role: UserRole): string {
  return role === "admin" ? "/admin" : "/customer";
}

export async function requireRole(role: UserRole): Promise<AuthSession> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== role) {
    redirect(getRoleHome(session.role));
  }
  return session;
}
