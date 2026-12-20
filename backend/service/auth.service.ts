import {
  Admin,
  toAdminPublic,
  type AdminPublic,
} from "../models/admin.model.js";
import { AppError } from "./error.service.js";
import { verifyPassword } from "./password.service.js";
import {
  hashToken,
  hashesMatch,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "./token.service.js";

export interface AuthSessionResult {
  admin: AdminPublic;
  accessToken: string;
  refreshToken: string;
}

export function getAdminEmailDomain(): string {
  return (process.env.ADMIN_EMAIL_DOMAIN || "@company.xyz").trim().toLowerCase();
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isAllowedAdminEmail(email: string, domain?: string): boolean {
  const allowedDomain = (domain ?? getAdminEmailDomain()).trim().toLowerCase();
  const normalized = normalizeEmail(email);
  return normalized.endsWith(allowedDomain) && normalized.length > allowedDomain.length;
}

export async function loginAdmin(input: {
  email: string;
  password: string;
}): Promise<AuthSessionResult> {
  const email = normalizeEmail(input.email);

  if (!isAllowedAdminEmail(email)) {
    throw new AppError(
      403,
      `Email must belong to the ${getAdminEmailDomain()} domain`,
      "INVALID_ADMIN_DOMAIN"
    );
  }

  const admin = await Admin.findOne({ email, role: "admin" }).select(
    "+passwordHash +refreshTokenHash"
  );

  if (!admin) {
    throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
  }

  const passwordValid = await verifyPassword(input.password, admin.passwordHash);
  if (!passwordValid) {
    throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
  }

  const publicAdmin = toAdminPublic(admin);
  const accessToken = signAccessToken(publicAdmin);
  const refreshToken = signRefreshToken(publicAdmin);

  admin.refreshTokenHash = hashToken(refreshToken);
  await admin.save();

  return { admin: publicAdmin, accessToken, refreshToken };
}

export async function refreshAdminSession(
  refreshToken: string
): Promise<AuthSessionResult> {
  const payload = verifyRefreshToken(refreshToken);

  const admin = await Admin.findById(payload.sub).select("+refreshTokenHash");
  if (!admin || admin.role !== "admin") {
    throw new AppError(401, "Invalid refresh token", "INVALID_REFRESH_TOKEN");
  }

  if (!hashesMatch(refreshToken, admin.refreshTokenHash)) {
    admin.refreshTokenHash = null;
    await admin.save();
    throw new AppError(401, "Refresh token revoked", "REFRESH_TOKEN_REVOKED");
  }

  const publicAdmin = toAdminPublic(admin);
  const nextAccessToken = signAccessToken(publicAdmin);
  const nextRefreshToken = signRefreshToken(publicAdmin);

  admin.refreshTokenHash = hashToken(nextRefreshToken);
  await admin.save();

  return {
    admin: publicAdmin,
    accessToken: nextAccessToken,
    refreshToken: nextRefreshToken,
  };
}

export async function logoutAdmin(refreshToken?: string): Promise<void> {
  if (!refreshToken) {
    return;
  }

  try {
    const payload = verifyRefreshToken(refreshToken);
    const admin = await Admin.findById(payload.sub).select("+refreshTokenHash");
    if (admin && hashesMatch(refreshToken, admin.refreshTokenHash)) {
      admin.refreshTokenHash = null;
      await admin.save();
    }
  } catch {
    // Clearing cookies is still safe even when the presented token is expired/invalid.
  }
}

export async function getAdminProfile(adminId: string): Promise<AdminPublic> {
  const admin = await Admin.findById(adminId);
  if (!admin || admin.role !== "admin") {
    throw new AppError(401, "Admin account not found", "UNAUTHORIZED");
  }
  return toAdminPublic(admin);
}
