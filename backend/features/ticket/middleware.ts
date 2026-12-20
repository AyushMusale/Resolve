import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { TICKET_STATUSES } from "../../models/ticket.model.js";
import { normalizeEmail } from "../../service/auth.service.js";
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

export const myTicketsQuerySchema = z.object({
  email: z
    .string({ required_error: "Email query parameter is required" })
    .trim()
    .min(1, "Email query parameter is required")
    .email("Invalid email format")
    .max(254, "Email must be at most 254 characters"),
});

export function validateMyTicketsQuery(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const parsed = myTicketsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid email query parameter";
    next(new AppError(400, message, "VALIDATION_ERROR"));
    return;
  }

  res.locals.myTicketsEmail = normalizeEmail(parsed.data.email);
  next();
}

export const updateTicketBodySchema = z
  .object({
    id: z
      .string({ required_error: "Ticket id is required" })
      .trim()
      .regex(/^[a-fA-F0-9]{24}$/, "Invalid ticket id"),
    assignedTo: z
      .union([
        z
          .string()
          .trim()
          .min(1, "assignedTo cannot be empty")
          .max(120, "assignedTo must be at most 120 characters"),
        z.null(),
      ])
      .optional(),
    status: z.enum(TICKET_STATUSES).optional(),
  })
  .refine(
    (data) => data.assignedTo !== undefined || data.status !== undefined,
    { message: "Provide at least one field to update (assignedTo or status)" }
  );

export function validateUpdateTicketBody(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const parsed = updateTicketBodySchema.safeParse(req.body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid ticket update payload";
    next(new AppError(400, message, "VALIDATION_ERROR"));
    return;
  }

  req.body = parsed.data;
  next();
}
