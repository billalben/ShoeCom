import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth, type AuthUser } from "@/lib/auth";

/**
 * The current session, read once per request. `connection()` marks this as
 * request-time work: Better Auth uses crypto while reading the session, which
 * Cache Components refuses during a (runtime) prerender.
 */
export const getSession = cache(async () => {
  await connection();
  return auth.api.getSession({ headers: await headers() });
});

export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await getSession();
  return session?.user ?? null;
}

export function isAdmin(user: AuthUser | null): user is AuthUser {
  return user?.role === "admin";
}

/** Signed-in user, or redirect to sign-in (returning to `next` afterwards). */
export async function requireUser(next?: string): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in");
  }
  return user;
}

/** Admin user, or redirect home. Fails closed: no session or no role = denied. */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!isAdmin(user)) redirect("/");
  return user;
}

/** Admin user or null, for places that can't redirect (e.g. upload routes). */
export async function getAdminUser(): Promise<AuthUser | null> {
  const user = await getCurrentUser();
  return isAdmin(user) ? user : null;
}
