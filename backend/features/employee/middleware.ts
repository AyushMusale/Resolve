import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../../service/error.service.js";

export const employeesQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(120, "Search query must be at most 120 characters")
    .optional(),
});

export function validateEmployeesQuery(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const parsed = employeesQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid search query";
    next(new AppError(400, message, "VALIDATION_ERROR"));
    return;
  }

  res.locals.employeeSearch = parsed.data.q;
  next();
}
