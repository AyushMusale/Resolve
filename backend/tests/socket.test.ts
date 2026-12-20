import assert from "node:assert/strict";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { io as createClient, type Socket } from "socket.io-client";
import { createApp } from "../app.js";
import { Ticket, type TicketRecord } from "../models/ticket.model.js";
import { closeSocketServer, initSocketServer } from "../service/socket.service.js";
import type { TicketPublic } from "../service/ticket.service.js";
import {
  ACCESS_TOKEN_COOKIE,
  signAccessToken,
  signRefreshToken,
} from "../service/token.service.js";

process.env.NODE_ENV = "test";
process.env.CLIENT_ORIGIN = "http://localhost:5173";
process.env.JWT_ACCESS_SECRET = "test-access-secret-key-at-least-32-chars!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-key-at-least-32-chars!";

function connectWithCookie(url: string, cookie?: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = createClient(url, {
      transports: ["websocket"],
      forceNew: true,
      reconnection: false,
      extraHeaders: cookie ? { cookie } : undefined,
    });

    const onConnect = () => {
      socket.off("connect_error", onError);
      resolve(socket);
    };
    const onError = (err: Error) => {
      socket.off("connect", onConnect);
      socket.close();
      reject(err);
    };

    socket.once("connect", onConnect);
    socket.once("connect_error", onError);
  });
}

describe("Socket.IO admin room and ticket:created", () => {
  let server: http.Server;
  let baseUrl: string;
  let events: string[] = [];

  const originalCreate = Ticket.create;

  before(async () => {
    Ticket.create = (async (doc: TicketRecord) => {
      events.push("db:saved");
      const now = new Date("2026-12-20T12:00:00.000Z");
      return {
        _id: new mongoose.Types.ObjectId(),
        ...doc,
        createdAt: now,
        updatedAt: now,
      };
    }) as unknown as typeof Ticket.create;

    const app = createApp();
    server = http.createServer(app);
    initSocketServer(server);
    server.listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Unexpected server address");
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    Ticket.create = originalCreate;
    await closeSocketServer();
    if (server.listening) {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });

  it("rejects unauthenticated and wrong-token socket connections", async () => {
    await assert.rejects(() => connectWithCookie(baseUrl));

    const refreshToken = signRefreshToken({
      id: "admin-1",
      email: "admin@company.xyz",
      role: "admin",
    });
    await assert.rejects(() =>
      connectWithCookie(baseUrl, `${ACCESS_TOKEN_COOKIE}=${refreshToken}`)
    );
  });

  it("emits ticket:created to admin room only after DB persistence", async () => {
    events = [];
    const accessToken = signAccessToken({
      id: "admin-1",
      email: "admin@company.xyz",
      role: "admin",
    });

    const socket = await connectWithCookie(
      baseUrl,
      `${ACCESS_TOKEN_COOKIE}=${accessToken}`
    );

    try {
      const received: TicketPublic[] = [];
      const gotEvent = new Promise<TicketPublic>((resolve) => {
        socket.once("ticket:created", (payload: TicketPublic) => {
          events.push("socket:emitted");
          received.push(payload);
          resolve(payload);
        });
      });

      // Invalid request must not emit ticket:created.
      const invalidRes = await fetch(`${baseUrl}/create-ticket`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "", email: "bad", problemDescription: "" }),
      });
      assert.equal(invalidRes.status, 400);

      // Valid request persists to DB first, then broadcasts ticket:created.
      const validRes = await fetch(`${baseUrl}/create-ticket`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Jane Doe",
          email: "jane@example.com",
          problemDescription: "Email sync broken",
        }),
      });
      assert.equal(validRes.status, 201);
      const validBody = (await validRes.json()) as { ticket: TicketPublic };

      const emittedTicket = await gotEvent;
      assert.equal(received.length, 1);
      assert.deepEqual(events, ["db:saved", "socket:emitted"]);
      assert.equal(emittedTicket.id, validBody.ticket.id);
      assert.equal(emittedTicket.status, "pending");
      assert.equal(emittedTicket.assignedTo, null);
    } finally {
      socket.close();
    }
  });
});
