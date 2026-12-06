/**
 * Grant (or revoke) the admin role.
 *
 *   pnpm admin:promote you@example.com
 *   pnpm admin:promote you@example.com --revoke
 *
 * The user must have signed up first.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

const [email, flag] = process.argv.slice(2);

if (!email || (flag && flag !== "--revoke")) {
  console.error("Usage: pnpm admin:promote <email> [--revoke]");
  process.exit(1);
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

const role = flag === "--revoke" ? "customer" : "admin";

try {
  const user = await prisma.user.update({
    where: { email: email.trim().toLowerCase() },
    data: { role },
    select: { email: true, role: true },
  });
  console.log(`${user.email} is now ${user.role}.`);
} catch {
  console.error(`No user with email ${email}. Sign up first, then retry.`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
