import crypto from "node:crypto";
import type { CookieOptions } from "express";
import jwt, { type SignOptions } from "jsonwebtoken";
import { getEnv } from "../config/env.js";
import type { AdminRole } from "../models/admin.model.js";
import { AppError } from "./error.service.js";

export const ACCESS_TOKEN_COOKIE = "accessToken";
export const REFRESH_TOKEN_COOKIE = "refreshToken";

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: AdminRole;
  type: "access" | "refresh";
}

const DURATION_UNITS_MS: Record<string, number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

export function parseDurationToMs(duration: string): number {
  const match = /^(\d+)([smhd])$/.exec(duration.trim());
  if (!match) {
    throw new Error(`Invalid duration format: "${duration}". Use e.g. 15m, 7d.`);
  }
  const amount = Number(match[1]);
  const unit = match[2];
  const multiplier = unit ? DURATION_UNITS_MS[unit] : undefined;
  if (!multiplier || !Number.isFinite(amount) || amount <= 0) {
    throw new Error(`Invalid duration value: "${duration}".`);
  }
  return amount * multiplier;
}

export function signAccessToken(user: {
  id: string;
  email: string;
  role: AdminRole;
}): string {
  const env = getEnv();
  const payload: AuthTokenPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    type: "access",
  };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"],
  });
}

export function signRefreshToken(user: {
  id: string;
  email: string;
  role: AdminRole;
}): string {
  const env = getEnv();
  const payload: AuthTokenPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    type: "refresh",
  };
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions["expiresIn"],
    jwtid: crypto.randomUUID(),
  });
}

function verifyToken(
  token: string,
  secret: string,
  expectedType: "access" | "refresh"
): AuthTokenPayload {
  try {
    const decoded = jwt.verify(token, secret);
    if (typeof decoded !== "object" || decoded === null) {
      throw new AppError(401, "Invalid authentication token", "INVALID_TOKEN");
    }

    const { sub, email, role, type } = decoded as Record<string, unknown>;
    if (
      typeof sub !== "string" ||
      typeof email !== "string" ||
      role !== "admin" ||
      type !== expectedType
    ) {
      throw new AppError(401, "Invalid authentication token", "INVALID_TOKEN");
    }

    return { sub, email, role, type };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError(401, "Authentication token expired", "TOKEN_EXPIRED");
    }
    throw new AppError(401, "Invalid authentication token", "INVALID_TOKEN");
  }
}

export function verifyAccessToken(token: string): AuthTokenPayload {
  return verifyToken(token, getEnv().JWT_ACCESS_SECRET, "access");
}

export function verifyRefreshToken(token: string): AuthTokenPayload {
  return verifyToken(token, getEnv().JWT_REFRESH_SECRET, "refresh");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function hashesMatch(token: string, storedHash: string | null): boolean {
  if (!storedHash) {
    return false;
  }
  const actual = Buffer.from(hashToken(token), "hex");
  const expected = Buffer.from(storedHash, "hex");
  if (actual.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(actual, expected);
}

export function getAccessCookieOptions(): CookieOptions {
  const env = getEnv();
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: parseDurationToMs(env.JWT_ACCESS_EXPIRES_IN),
  };
}

export function getRefreshCookieOptions(): CookieOptions {
  const env = getEnv();
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN),
  };
}

export function getClearCookieOptions(path: string): CookieOptions {
  const env = getEnv();
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path,
  };
}
