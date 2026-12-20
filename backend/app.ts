import cookieParser from "cookie-parser";
import cors from "cors";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import authRouter from "./features/auth/route.js";
import employeeRouter from "./features/employee/route.js";
import ticketRouter from "./features/ticket/route.js";
import { AppError } from "./service/error.service.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
      credentials: true,
    })
  );
  app.use(express.json({ limit: "16kb" }));
  app.use(cookieParser());

  app.get("/api/health", (_req, res) => {
    res.status(200).json({
      success: true,
      message: "Server is healthy",
      status: "ok",
    });
  });

  app.use("/api/auth", authRouter);
  app.use("/", employeeRouter);
  app.use("/", ticketRouter);

  app.use((_req, _res, next) => {
    next(new AppError(404, "Route not found", "NOT_FOUND"));
  });

  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
      if (err instanceof AppError) {
        res.status(err.statusCode).json({
          success: false,
          message: err.message,
          error: {
            code: err.code,
          },
        });
        return;
      }

      if (
        typeof err === "object" &&
        err !== null &&
        "type" in err &&
        err.type === "entity.parse.failed"
      ) {
        res.status(400).json({
          success: false,
          message: "Malformed JSON request body",
          error: {
            code: "INVALID_JSON",
          },
        });
        return;
      }

      console.error("Unhandled server error:", err);
      res.status(500).json({
        success: false,
        message: "Internal server error",
        error: {
          code: "INTERNAL_SERVER_ERROR",
        },
      });
    }
  );

  return app;
}
