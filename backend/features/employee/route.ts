import { Router } from "express";
import { requireAdmin, requireAuth } from "../auth/middleware.js";
import { getEmployeesHandler } from "./controller.js";
import { validateEmployeesQuery } from "./middleware.js";

const employeeRouter = Router();

employeeRouter.get(
  "/employees",
  requireAuth,
  requireAdmin,
  validateEmployeesQuery,
  getEmployeesHandler
);

export default employeeRouter;
