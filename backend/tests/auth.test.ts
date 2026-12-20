import assert from "node:assert/strict";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import { Admin } from "../models/admin.model.js";
import { isAllowedAdminEmail } from "../service/auth.service.js";
import { hashPassword, verifyPassword } from "../service/password.service.js";
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  hashToken,
  hashesMatch,
  parseDurationToMs,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "../service/token.service.js";

process.env.NODE_ENV = "test";
process.env.PORT = "5001";
process.env.CLIENT_ORIGIN = "http://localhost:5173";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/resolve-test";
process.env.JWT_ACCESS_SECRET = "test-access-secret-key-at-least-32-chars!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-key-at-least-32-chars!";
process.env.JWT_ACCESS_EXPIRES_IN = "15m";
process.env.JWT_REFRESH_EXPIRES_IN = "7d";
process.env.ADMIN_EMAIL_DOMAIN = "@company.xyz";

interface MockAdminState {
  _id: mongoose.Types.ObjectId;
  email: string;
  passwordHash: string;
  role: "admin";
  refreshTokenHash: string | null;
  createdAt: Date;
  updatedAt: Date;
  save: () => Promise<MockAdminState>;
}

function parseSetCookies(res: Response): Record<string, string> {
  const cookies: Record<string, string> = {};
  const headers = res.headers.getSetCookie();
  for (const header of headers) {
    const firstPart = header.split(";")[0];
    if (!firstPart) continue;
    const eqIndex = firstPart.indexOf("=");
    if (eqIndex === -1) continue;
    const name = firstPart.slice(0, eqIndex).trim();
    const value = firstPart.slice(eqIndex + 1).trim();
    cookies[name] = value;
  }
  return cookies;
}

describe("Auth services", () => {
  it("enforces exact admin email domain suffix", () => {
    assert.equal(isAllowedAdminEmail("admin@company.xyz"), true);
    assert.equal(isAllowedAdminEmail("  ADMIN@Company.XYZ  "), true);
    assert.equal(isAllowedAdminEmail("admin@other.com"), false);
    assert.equal(isAllowedAdminEmail("admin@company.xyz.evil.com"), false);
    assert.equal(isAllowedAdminEmail("@company.xyz"), false);
  });

  it("hashes and verifies passwords with bcrypt", async () => {
    const hash = await hashPassword("super-secret-password");
    assert.notEqual(hash, "super-secret-password");
    assert.equal(await verifyPassword("super-secret-password", hash), true);
    assert.equal(await verifyPassword("wrong-password", hash), false);
  });

  it("signs, verifies, distinguishes, and hashes tokens", () => {
    assert.equal(parseDurationToMs("15m"), 15 * 60 * 1000);
    assert.equal(parseDurationToMs("7d"), 7 * 24 * 60 * 60 * 1000);

    const user = { id: "user-123", email: "admin@company.xyz", role: "admin" as const };
    const access = signAccessToken(user);
    const refresh = signRefreshToken(user);

    assert.equal(verifyAccessToken(access).type, "access");
    assert.equal(verifyRefreshToken(refresh).type, "refresh");

    assert.throws(() => verifyAccessToken(refresh));
    assert.throws(() => verifyRefreshToken(access));

    const digest = hashToken(refresh);
    assert.equal(hashesMatch(refresh, digest), true);
    assert.equal(hashesMatch("other-token", digest), false);
    assert.equal(hashesMatch(refresh, null), false);
  });
});

describe("Auth HTTP API", () => {
  let server: http.Server;
  let baseUrl: string;
  let mockAdmin: MockAdminState;

  const originalFindOne = Admin.findOne;
  const originalFindById = Admin.findById;

  before(async () => {
    const passwordHash = await hashPassword("CorrectPass123!");
    mockAdmin = {
      _id: new mongoose.Types.ObjectId(),
      email: "admin@company.xyz",
      passwordHash,
      role: "admin",
      refreshTokenHash: null,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      async save() {
        this.updatedAt = new Date();
        return this;
      },
    };

    Admin.findOne = ((filter: Record<string, unknown>) => ({
      select: async () =>
        filter.email === mockAdmin.email && filter.role === mockAdmin.role
          ? mockAdmin
          : null,
    })) as unknown as typeof Admin.findOne;

    Admin.findById = ((id: string) => {
      const match = id === mockAdmin._id.toString() ? mockAdmin : null;
      const result = Promise.resolve(match) as Promise<MockAdminState | null> & {
        select: () => Promise<MockAdminState | null>;
      };
      result.select = async () => match;
      return result;
    }) as unknown as typeof Admin.findById;

    const app = createApp();
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Unexpected server address");
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    Admin.findOne = originalFindOne;
    Admin.findById = originalFindById;
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  });

  it("responds to GET /api/health", async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {
      success: true,
      message: "Server is healthy",
      status: "ok",
    });
  });

  it("rejects malformed input, invalid domains, and bad credentials", async () => {
    const badFormat = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "not-an-email", password: "x" }),
    });
    assert.equal(badFormat.status, 400);
    const badFormatBody = (await badFormat.json()) as {
      success: boolean;
      message: string;
    };
    assert.equal(badFormatBody.success, false);
    assert.equal(typeof badFormatBody.message, "string");

    const wrongDomain = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "user@gmail.com", password: "CorrectPass123!" }),
    });
    assert.equal(wrongDomain.status, 403);

    const spoofedDomain = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "user@company.xyz.evil.com",
        password: "CorrectPass123!",
      }),
    });
    assert.equal(spoofedDomain.status, 403);

    const unknownUser = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "nobody@company.xyz",
        password: "CorrectPass123!",
      }),
    });
    assert.equal(unknownUser.status, 401);

    const wrongPass = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "admin@company.xyz",
        password: "WrongPassword!",
      }),
    });
    assert.equal(wrongPass.status, 401);
  });

  it("completes login -> me -> refresh rotation -> reuse rejection -> logout", async () => {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "ADMIN@company.xyz",
        password: "CorrectPass123!",
      }),
    });
    assert.equal(loginRes.status, 200);

    const loginBody = (await loginRes.json()) as {
      success: boolean;
      message: string;
      admin: Record<string, unknown>;
    };
    assert.equal(loginBody.success, true);
    assert.equal(typeof loginBody.message, "string");
    assert.equal(loginBody.admin.email, "admin@company.xyz");
    assert.equal(loginBody.admin.role, "admin");
    assert.equal("passwordHash" in loginBody.admin, false);
    assert.equal("refreshTokenHash" in loginBody.admin, false);

    const setCookieHeaders = loginRes.headers.getSetCookie();
    assert.equal(setCookieHeaders.length, 2);
    for (const header of setCookieHeaders) {
      assert.match(header, /HttpOnly/i);
      assert.match(header, /SameSite=Lax/i);
    }

    const cookies = parseSetCookies(loginRes);
    const accessToken1 = cookies[ACCESS_TOKEN_COOKIE];
    const refreshToken1 = cookies[REFRESH_TOKEN_COOKIE];
    assert.ok(accessToken1);
    assert.ok(refreshToken1);
    assert.equal(hashesMatch(refreshToken1, mockAdmin.refreshTokenHash), true);

    const unauthMe = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(unauthMe.status, 401);

    const wrongTypeMe = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { cookie: `${ACCESS_TOKEN_COOKIE}=${refreshToken1}` },
    });
    assert.equal(wrongTypeMe.status, 401);

    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { cookie: `${ACCESS_TOKEN_COOKIE}=${accessToken1}` },
    });
    assert.equal(meRes.status, 200);
    const meBody = (await meRes.json()) as {
      success: boolean;
      message: string;
      admin: Record<string, unknown>;
    };
    assert.equal(meBody.success, true);
    assert.equal(typeof meBody.message, "string");
    assert.equal(meBody.admin.email, "admin@company.xyz");

    const refreshRes = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: "POST",
      headers: { cookie: `${REFRESH_TOKEN_COOKIE}=${refreshToken1}` },
    });
    assert.equal(refreshRes.status, 200);
    const refreshedCookies = parseSetCookies(refreshRes);
    const refreshToken2 = refreshedCookies[REFRESH_TOKEN_COOKIE];
    assert.ok(refreshToken2);
    assert.notEqual(refreshToken2, refreshToken1);

    const reusedRefreshRes = await fetch(`${baseUrl}/api/auth/refresh`, {
      method: "POST",
      headers: { cookie: `${REFRESH_TOKEN_COOKIE}=${refreshToken1}` },
    });
    assert.equal(reusedRefreshRes.status, 401);
    assert.equal(mockAdmin.refreshTokenHash, null);

    // Log in again and verify clean logout revokes refreshTokenHash.
    const reloginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "admin@company.xyz",
        password: "CorrectPass123!",
      }),
    });
    assert.equal(reloginRes.status, 200);
    const reloginCookies = parseSetCookies(reloginRes);
    const refreshToken3 = reloginCookies[REFRESH_TOKEN_COOKIE];
    assert.ok(refreshToken3);
    assert.ok(mockAdmin.refreshTokenHash);

    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { cookie: `${REFRESH_TOKEN_COOKIE}=${refreshToken3}` },
    });
    assert.equal(logoutRes.status, 200);
    const logoutBody = (await logoutRes.json()) as {
      success: boolean;
      message: string;
    };
    assert.equal(logoutBody.success, true);
    assert.equal(logoutBody.message, "Logged out successfully");
    assert.equal(mockAdmin.refreshTokenHash, null);
    const logoutCookies = parseSetCookies(logoutRes);
    assert.equal(logoutCookies[ACCESS_TOKEN_COOKIE], "");
    assert.equal(logoutCookies[REFRESH_TOKEN_COOKIE], "");
  });
});
