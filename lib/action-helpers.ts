import "server-only";
import { notFound } from "next/navigation";
import type { SubmissionResult } from "@conform-to/react";
import { z } from "zod";
import { Prisma } from "@/lib/generated/prisma/client";
import { requireAdmin } from "@/lib/session";
import { limitAdmin, RateLimitError } from "@/lib/ratelimit";

export type ActionState = SubmissionResult | undefined;

const idSchema = z.string().trim().min(1).max(100);

/** A missing or malformed id means the record doesn't exist: show the 404. */
export function parseId(value: unknown): string {
  const result = idSchema.safeParse(value);
  if (!result.success) notFound();
  return result.data;
}

/** Prisma throws P2025 when update/delete targets a row that's already gone. */
export async function orNotFound<T>(query: Promise<T>): Promise<T> {
  try {
    return await query;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      notFound();
    }
    throw error;
  }
}

/** True when a unique constraint (e.g. product SKU) rejected the write. */
export function isUniqueViolation(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

/** Admin gate + write rate limit, shared by every dashboard mutation. */
export async function requireAdminWrite() {
  const user = await requireAdmin();
  if (!(await limitAdmin(user.id))) throw new RateLimitError();
  return user;
}

export const rateLimitedReply = (submission: {
  reply: (o: { formErrors: string[] }) => SubmissionResult;
}) => submission.reply({ formErrors: [new RateLimitError().message] });
