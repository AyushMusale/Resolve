import "dotenv/config";
import http from "node:http";
import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./db/connect.js";
import { closeSocketServer, initSocketServer } from "./service/socket.service.js";

async function start(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is required");
  }
  const port = Number(process.env.PORT) || 5000;

  await connectDatabase(mongoUri);

  const app = createApp();
  const server = http.createServer(app);
  initSocketServer(server);

  server.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`${signal} received, shutting down...`);
    await closeSocketServer();
    if (server.listening) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectDatabase();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

start().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
