import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { logger } from "./logger";

const DEFAULT_ADMIN_USERNAME = "admin";
const DEFAULT_ADMIN_PASSWORD = "admin123";

export async function seedDefaultAdmin(): Promise<void> {
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(usersTable);

  if (Number(count) > 0) return;

  const passwordHash = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 10);
  await db.insert(usersTable).values({
    username: DEFAULT_ADMIN_USERNAME,
    passwordHash,
    firstName: "المدير",
    lastName: null,
    email: null,
    profileImageUrl: null,
    role: "admin",
  });

  logger.info(
    { username: DEFAULT_ADMIN_USERNAME },
    "Seeded default admin user (change the password after first login)",
  );
}
