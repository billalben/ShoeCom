import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  DATABASE_URL: z.url(),

  UPSTASH_REDIS_REST_URL: z.url(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),

  KINDE_CLIENT_ID: z.string().min(1),
  KINDE_CLIENT_SECRET: z.string().min(1),
  KINDE_ISSUER_URL: z.url(),
  KINDE_SITE_URL: z.url(),
  KINDE_POST_LOGIN_REDIRECT_URL: z.url(),
  KINDE_POST_LOGOUT_REDIRECT_URL: z.url(),

  UPLOADTHING_TOKEN: z.string().min(1),

  ADMIN_USER_DASHBOARD: z.string().min(1),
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
