export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Fail fast on boot with a readable error if any server env var is missing.
    await import("@/lib/env");
  }
}
