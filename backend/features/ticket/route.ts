import { Router } from "express";
import { requireAdmin, requireAuth } from "../auth/middleware.js";
import {
  createTicketHandler,
  getCompletedTicketsMonthlyHandler,
  getMyTicketsHandler,
  getTicketsHandler,
  updateTicketHandler,
} from "./controller.js";
import {
  validateCreateTicketBody,
  validateMyTicketsQuery,
  validateUpdateTicketBody,
} from "./middleware.js";

const ticketRouter = Router();

ticketRouter.post("/create-ticket", validateCreateTicketBody, createTicketHandler);
ticketRouter.patch(
  "/create-ticket",
  requireAuth,
  requireAdmin,
  validateUpdateTicketBody,
  updateTicketHandler
);
ticketRouter.get("/tickets", requireAuth, requireAdmin, getTicketsHandler);
ticketRouter.get("/mytickets", validateMyTicketsQuery, getMyTicketsHandler);
ticketRouter.get("/reports/completed", requireAuth, requireAdmin, getCompletedTicketsMonthlyHandler);

export default ticketRouter;
