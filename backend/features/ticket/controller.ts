import type { Request, Response } from "express";
import {
  createTicket,
  getActiveTickets,
  getCompletedTicketsReport,
  getTicketsByEmail,
  updateTicket,
  type CreateTicketInput,
  type UpdateTicketInput,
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

export async function getMyTicketsHandler(
  _req: Request,
  res: Response
): Promise<void> {
  const email = res.locals.myTicketsEmail as string;
  const tickets = await getTicketsByEmail(email);
  res.status(200).json({
    success: true,
    message: "Tickets fetched successfully",
    tickets,
  });
}

export async function getCompletedTicketsMonthlyHandler(
  _req: Request,
  res: Response
): Promise<void> {
  const report = await getCompletedTicketsReport();
  res.status(200).json({
    success: true,
    message: "Completed tickets report fetched successfully",
    count: report.monthlyCount,
    tickets: report.tickets,
  });
}

export async function updateTicketHandler(
  req: Request,
  res: Response
): Promise<void> {
  const { id, assignedTo, status } = req.body as UpdateTicketInput;
  const ticket = await updateTicket({ id, assignedTo, status });
  res.status(200).json({
    success: true,
    message: "Ticket updated successfully",
    ticket,
  });
}
