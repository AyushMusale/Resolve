import { Router } from "express";
import { createTicketHandler } from "./controller.js";
import { validateCreateTicketBody } from "./middleware.js";

const ticketRouter = Router();

ticketRouter.post("/create-ticket", validateCreateTicketBody, createTicketHandler);

export default ticketRouter;
