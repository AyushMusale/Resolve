import type { Request, Response } from "express";
import {
  createTicket,
  getActiveTickets,
  type CreateTicketInput,
} from "../../service/ticket.service.js";

export async function createTicketHandler(
  req: Request,
  res: Response
): Promise<void> {
  const { name, email, problemDescription } = req.body as CreateTicketInput;
  const ticket = await createTicket({ name, email, problemDescription });
  res.status(201).json({
    success: true,
    message: "Ticket created successfully",
    ticket,
  });
}

export async function getTicketsHandler(
  _req: Request,
  res: Response
): Promise<void> {
  const tickets = await getActiveTickets();
  res.status(200).json({
    success: true,
    message: "Tickets fetched successfully",
    tickets,
  });
}
