import { Ticket, type TicketDocument, type TicketStatus } from "../models/ticket.model.js";
import { normalizeEmail } from "./auth.service.js";

export interface CreateTicketInput {
  name: string;
  email: string;
  problemDescription: string;
}

export interface TicketPublic {
  id: string;
  name: string;
  email: string;
  problemDescription: string;
  assignedTo: string | null;
  status: TicketStatus;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toTicketPublic(ticket: TicketDocument): TicketPublic {
  return {
    id: ticket._id.toString(),
    name: ticket.name,
    email: ticket.email,
    problemDescription: ticket.problemDescription,
    assignedTo: ticket.assignedTo,
    status: ticket.status,
    completedAt: ticket.completedAt,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  };
}

export async function createTicket(input: CreateTicketInput): Promise<TicketPublic> {
  const ticket = await Ticket.create({
    name: input.name.trim(),
    email: normalizeEmail(input.email),
    problemDescription: input.problemDescription.trim(),
    assignedTo: null,
    status: "pending",
    completedAt: null,
  });

  return toTicketPublic(ticket);
}

export async function getActiveTickets(): Promise<TicketPublic[]> {
  const tickets = await Ticket.find({
    status: { $in: ["pending", "assigned"] },
  }).sort({ createdAt: -1 });

  return tickets.map(toTicketPublic);
}
