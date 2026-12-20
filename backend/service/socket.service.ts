import type { Server as HttpServer } from "node:http";
import { Server as SocketIOServer } from "socket.io";
import type { TicketPublic } from "./ticket.service.js";
import { ACCESS_TOKEN_COOKIE, verifyAccessToken } from "./token.service.js";

export const ADMIN_ROOM = "admin";

let io: SocketIOServer | null = null;

function parseCookieHeader(header?: string): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) {
    return cookies;
  }

  for (const part of header.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex === -1) {
      continue;
    }
    const name = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!name) {
      continue;
    }
    try {
      cookies[name] = decodeURIComponent(rawValue);
    } catch {
      cookies[name] = rawValue;
    }
  }

  return cookies;
}

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const cookies = parseCookieHeader(socket.handshake.headers.cookie);
    const token = cookies[ACCESS_TOKEN_COOKIE];
    if (!token) {
      next(new Error("Authentication required"));
      return;
    }

    try {
      const payload = verifyAccessToken(token);
      if (payload.role !== "admin") {
        next(new Error("Admin access required"));
        return;
      }

      socket.data.admin = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
      };
      next();
    } catch {
      next(new Error("Invalid or expired authentication token"));
    }
  });

  io.on("connection", (socket) => {
    void socket.join(ADMIN_ROOM);
  });

  return io;
}

export function emitTicketCreated(ticket: TicketPublic): void {
  if (!io) {
    return;
  }
  io.to(ADMIN_ROOM).emit("ticket:created", ticket);
}

export function emitTicketUpdated(ticket: TicketPublic): void {
  if (!io) {
    return;
  }
  io.to(ADMIN_ROOM).emit("ticket:updated", ticket);
}

export function emitTicketAssigned(ticket: TicketPublic): void {
  if (!io) {
    return;
  }
  io.to(ADMIN_ROOM).emit("ticket:assigned", ticket);
}

export function emitTicketStatusChanged(ticket: TicketPublic): void {
  if (!io) {
    return;
  }
  io.to(ADMIN_ROOM).emit("ticket:status_changed", ticket);
}

export async function closeSocketServer(): Promise<void> {
  if (!io) {
    return;
  }
  const current = io;
  io = null;
  await new Promise<void>((resolve) => {
    current.close(() => resolve());
  });
}
