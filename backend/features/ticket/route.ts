import { Router } from "express";
import { requireAdmin, requireAuth } from "../auth/middleware.js";
import { createTicketHandler, getTicketsHandler } from "./controller.js";
import { validateCreateTicketBody } from "./middleware.js";

const ticketRouter = Router();

ticketRouter.post("/create-ticket", validateCreateTicketBody, createTicketHandler);
ticketRouter.get("/tickets", requireAuth, requireAdmin, getTicketsHandler);

export default ticketRouter;
