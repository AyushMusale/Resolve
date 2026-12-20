import assert from "node:assert/strict";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import { Ticket, type TicketRecord } from "../models/ticket.model.js";
import {
  ACCESS_TOKEN_COOKIE,
  signAccessToken,
  signRefreshToken,
} from "../service/token.service.js";

process.env.NODE_ENV = "test";
process.env.CLIENT_ORIGIN = "http://localhost:5173";
process.env.JWT_ACCESS_SECRET = "test-access-secret-key-at-least-32-chars!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-key-at-least-32-chars!";

describe("POST /create-ticket", () => {
  let server: http.Server;
  let baseUrl: string;
  let lastCreatedPayload: Partial<TicketRecord> | null = null;

  const originalCreate = Ticket.create;

  before(async () => {
    Ticket.create = (async (doc: TicketRecord) => {
      lastCreatedPayload = doc;
      const now = new Date("2026-12-20T12:00:00.000Z");
      return {
        _id: new mongoose.Types.ObjectId(),
        ...doc,
        createdAt: now,
        updatedAt: now,
      };
    }) as unknown as typeof Ticket.create;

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
    Ticket.create = originalCreate;
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  });

  it("rejects missing or invalid ticket fields", async () => {
    const missingName = await fetch(`${baseUrl}/create-ticket`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "   ",
        email: "employee@example.com",
        problemDescription: "Laptop will not boot",
      }),
    });
    assert.equal(missingName.status, 400);
    const missingNameBody = (await missingName.json()) as {
      success: boolean;
      message: string;
    };
    assert.equal(missingNameBody.success, false);
    assert.equal(typeof missingNameBody.message, "string");

    const badEmail = await fetch(`${baseUrl}/create-ticket`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Jane Doe",
        email: "not-an-email",
        problemDescription: "Laptop will not boot",
      }),
    });
    assert.equal(badEmail.status, 400);

    const missingDescription = await fetch(`${baseUrl}/create-ticket`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Jane Doe",
        email: "employee@example.com",
        problemDescription: "",
      }),
    });
    assert.equal(missingDescription.status, 400);
  });

  it("creates a pending unassigned ticket and ignores admin-only fields from client", async () => {
    lastCreatedPayload = null;

    const res = await fetch(`${baseUrl}/create-ticket`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "  Jane Doe  ",
        email: "  Jane.Doe@Example.com ",
        problemDescription: "  VPN fails to connect  ",
        status: "resolved",
        assignedTo: "admin@company.xyz",
        completedAt: "2026-12-20T00:00:00.000Z",
      }),
    });

    assert.equal(res.status, 201);

    assert.deepEqual(lastCreatedPayload, {
      name: "Jane Doe",
      email: "jane.doe@example.com",
      problemDescription: "VPN fails to connect",
      assignedTo: null,
      status: "pending",
      completedAt: null,
    });

    const body = (await res.json()) as {
      success: boolean;
      message: string;
      ticket: Record<string, unknown>;
    };
    assert.equal(body.success, true);
    assert.equal(body.message, "Ticket created successfully");
    assert.equal(typeof body.ticket.id, "string");
    assert.equal(body.ticket.name, "Jane Doe");
    assert.equal(body.ticket.email, "jane.doe@example.com");
    assert.equal(body.ticket.problemDescription, "VPN fails to connect");
    assert.equal(body.ticket.status, "pending");
    assert.equal(body.ticket.assignedTo, null);
    assert.equal(body.ticket.completedAt, null);
  });
});

describe("GET /tickets", () => {
  let server: http.Server;
  let baseUrl: string;
  let lastFilter: Record<string, unknown> | null = null;
  let lastSort: Record<string, unknown> | null = null;

  const originalFind = Ticket.find;

  before(async () => {
    const now = new Date("2026-12-20T12:00:00.000Z");
    const docs = [
      {
        _id: new mongoose.Types.ObjectId(),
        name: "Jane Doe",
        email: "jane@example.com",
        problemDescription: "VPN fails to connect",
        assignedTo: null,
        status: "pending" as const,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        _id: new mongoose.Types.ObjectId(),
        name: "John Smith",
        email: "john@example.com",
        problemDescription: "Printer jam",
        assignedTo: "admin@company.xyz",
        status: "assigned" as const,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        _id: new mongoose.Types.ObjectId(),
        name: "Alice Roe",
        email: "alice@example.com",
        problemDescription: "Password reset",
        assignedTo: "admin@company.xyz",
        status: "resolved" as const,
        completedAt: now,
        createdAt: now,
        updatedAt: now,
      },
    ];

    Ticket.find = ((filter: { status?: { $in?: string[] } }) => {
      lastFilter = filter;
      const allowed = filter.status?.$in ?? [];
      const matched = docs.filter((doc) => allowed.includes(doc.status));
      return {
        sort: async (sortSpec: Record<string, unknown>) => {
          lastSort = sortSpec;
          return matched;
        },
      };
    }) as unknown as typeof Ticket.find;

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
    Ticket.find = originalFind;
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  });

  it("rejects unauthenticated and non-access-token requests", async () => {
    const unauth = await fetch(`${baseUrl}/tickets`);
    assert.equal(unauth.status, 401);
    const unauthBody = (await unauth.json()) as {
      success: boolean;
      message: string;
    };
    assert.equal(unauthBody.success, false);
    assert.equal(typeof unauthBody.message, "string");

    const refreshToken = signRefreshToken({
      id: "admin-1",
      email: "admin@company.xyz",
      role: "admin",
    });
    const wrongType = await fetch(`${baseUrl}/tickets`, {
      headers: { cookie: `${ACCESS_TOKEN_COOKIE}=${refreshToken}` },
    });
    assert.equal(wrongType.status, 401);
  });

  it("returns only pending and assigned tickets sorted newest first for admins", async () => {
    const accessToken = signAccessToken({
      id: "admin-1",
      email: "admin@company.xyz",
      role: "admin",
    });

    const res = await fetch(`${baseUrl}/tickets`, {
      headers: { cookie: `${ACCESS_TOKEN_COOKIE}=${accessToken}` },
    });
    assert.equal(res.status, 200);

    assert.deepEqual(lastFilter, {
      status: { $in: ["pending", "assigned"] },
    });
    assert.deepEqual(lastSort, { createdAt: -1 });

    const body = (await res.json()) as {
      success: boolean;
      message: string;
      tickets: Array<Record<string, unknown>>;
    };
    assert.equal(body.success, true);
    assert.equal(body.message, "Tickets fetched successfully");
    assert.equal(body.tickets.length, 2);
    assert.deepEqual(
      body.tickets.map((t) => t.status),
      ["pending", "assigned"]
    );
  });
});
