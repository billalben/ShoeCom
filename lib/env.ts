import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  DATABASE_URL: z.url(),

  UPSTASH_REDIS_REST_URL: z.url(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),

  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "Generate one with: openssl rand -base64 32"),
  BETTER_AUTH_URL: z.url(),

  UPLOADTHING_TOKEN: z.string().min(1),

  // Transactional email (verification, password reset). Needed in deployed
  // environments; without them, development logs emails to the console and
  // production skips sending (see lib/email.ts).
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

function parseEnv(): ServerEnv {
  // Escape hatch for tooling that imports server modules without real secrets
  // (for example a lint-only CI job). Never set this in a running deployment.
  if (process.env.SKIP_ENV_VALIDATION === "true") {
    return process.env as unknown as ServerEnv;
  }

  const result = serverEnvSchema.safeParse(process.env);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(
      `Invalid or missing environment variables:\n${issues}\n\n` +
        "Copy .env.example to .env and fill in every value.",
    );
  }
  return result.data;
}

export const env = parseEnv();
