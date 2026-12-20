import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../../service/error.service.js";

export const createTicketBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(120, "Name must be at most 120 characters"),
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Invalid email format")
    .max(254, "Email must be at most 254 characters"),
  problemDescription: z
    .string()
    .trim()
    .min(1, "Problem description is required")
    .max(2000, "Problem description must be at most 2000 characters"),
});

export function validateCreateTicketBody(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const parsed = createTicketBodySchema.safeParse(req.body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid ticket payload";
    next(new AppError(400, message, "VALIDATION_ERROR"));
    return;
  }

  req.body = parsed.data;
  next();
}
