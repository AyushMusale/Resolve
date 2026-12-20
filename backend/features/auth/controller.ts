import type { Request, Response } from "express";
import {
  getAdminProfile,
  loginAdmin,
  logoutAdmin,
  refreshAdminSession,
} from "../../service/auth.service.js";
import { AppError } from "../../service/error.service.js";
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  getAccessCookieOptions,
  getClearCookieOptions,
  getRefreshCookieOptions,
} from "../../service/token.service.js";

function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string
): void {
  res.cookie(ACCESS_TOKEN_COOKIE, accessToken, getAccessCookieOptions());
  res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, getRefreshCookieOptions());
}

function clearAuthCookies(res: Response): void {
  res.clearCookie(ACCESS_TOKEN_COOKIE, getClearCookieOptions("/"));
  res.clearCookie(REFRESH_TOKEN_COOKIE, getClearCookieOptions("/api/auth"));
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as { email: string; password: string };
  const session = await loginAdmin({ email, password });

  setAuthCookies(res, session.accessToken, session.refreshToken);
  res.status(200).json({
    success: true,
    message: "Login successful",
    admin: session.admin,
  });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
  if (typeof refreshToken !== "string" || refreshToken.length === 0) {
    clearAuthCookies(res);
    throw new AppError(401, "Refresh token required", "UNAUTHORIZED");
  }

  try {
    const session = await refreshAdminSession(refreshToken);
    setAuthCookies(res, session.accessToken, session.refreshToken);
    res.status(200).json({
      success: true,
      message: "Session refreshed",
      admin: session.admin,
    });
  } catch (error) {
    clearAuthCookies(res);
    throw error;
  }
}

export async function logout(req: Request, res: Response): Promise<void> {
  const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE];
  await logoutAdmin(typeof refreshToken === "string" ? refreshToken : undefined);
  clearAuthCookies(res);
  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.admin) {
    throw new AppError(401, "Authentication required", "UNAUTHORIZED");
  }
  const admin = await getAdminProfile(req.admin.id);
  res.status(200).json({
    success: true,
    message: "Admin profile fetched",
    admin,
  });
}
