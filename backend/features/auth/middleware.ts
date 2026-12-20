import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { getEnv } from "../../config/env.js";
import type { AdminRole } from "../../models/admin.model.js";
import {
  isAllowedAdminEmail,
  normalizeEmail,
} from "../../service/auth.service.js";
import { AppError } from "../../service/error.service.js";
import {
  ACCESS_TOKEN_COOKIE,
  verifyAccessToken,
} from "../../service/token.service.js";

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  role: AdminRole;
}

declare global {
  namespace Express {
    interface Request {
      admin?: AuthenticatedAdmin;
    }
  }
}

export const loginBodySchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});

export function validateLoginBody(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const parsed = loginBodySchema.safeParse(req.body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid login payload";
    next(new AppError(400, message, "VALIDATION_ERROR"));
    return;
  }

  const email = normalizeEmail(parsed.data.email);
  if (!isAllowedAdminEmail(email)) {
    next(
      new AppError(
        403,
        `Email must belong to the ${getEnv().ADMIN_EMAIL_DOMAIN} domain`,
        "INVALID_ADMIN_DOMAIN"
      )
    );
    return;
  }

  req.body = {
    email,
    password: parsed.data.password,
  };
  next();
}

export function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const token = req.cookies?.[ACCESS_TOKEN_COOKIE];
  if (typeof token !== "string" || token.length === 0) {
    next(new AppError(401, "Authentication required", "UNAUTHORIZED"));
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    req.admin = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
    };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.admin || req.admin.role !== "admin") {
    next(new AppError(403, "Admin access required", "FORBIDDEN"));
    return;
  }
  next();
}
