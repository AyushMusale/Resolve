import "dotenv/config";
import { z } from "zod";
import { connectDatabase, disconnectDatabase } from "../db/connect.js";
import { Admin } from "../models/admin.model.js";
import {
  getAdminEmailDomain,
  isAllowedAdminEmail,
  normalizeEmail,
} from "../service/auth.service.js";
import { hashPassword } from "../service/password.service.js";

const seedSchema = z.object({
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  SEED_ADMIN_EMAIL: z.string().email("SEED_ADMIN_EMAIL must be a valid email"),
  SEED_ADMIN_PASSWORD: z
    .string()
    .min(8, "SEED_ADMIN_PASSWORD must be at least 8 characters"),
});

async function seedAdmin(): Promise<void> {
  const parsed = seedSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid seed configuration: ${details}`);
  }

  const adminDomain = getAdminEmailDomain();
  const email = normalizeEmail(parsed.data.SEED_ADMIN_EMAIL);
  if (!isAllowedAdminEmail(email, adminDomain)) {
    throw new Error(`SEED_ADMIN_EMAIL must belong to ${adminDomain}`);
  }

  await connectDatabase(parsed.data.MONGODB_URI);

  const passwordHash = await hashPassword(parsed.data.SEED_ADMIN_PASSWORD);
  const existing = await Admin.findOne({ email });

  if (existing) {
    existing.passwordHash = passwordHash;
    existing.role = "admin";
    existing.refreshTokenHash = null;
    await existing.save();
    console.log(`Updated admin account: ${email}`);
  } else {
    await Admin.create({ email, passwordHash, role: "admin" });
    console.log(`Created admin account: ${email}`);
  }
}

seedAdmin()
  .catch((error) => {
    console.error("Admin seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
