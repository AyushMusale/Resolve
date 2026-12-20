import type { Request, Response } from "express";
import {
  createTicket,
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
