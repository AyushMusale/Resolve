import { Ticket, type TicketDocument, type TicketStatus } from "../models/ticket.model.js";
import { normalizeEmail } from "./auth.service.js";
import { AppError } from "./error.service.js";
import {
  emitTicketAssigned,
  emitTicketCreated,
  emitTicketStatusChanged,
  emitTicketUpdated,
} from "./socket.service.js";

export interface CreateTicketInput {
  name: string;
  email: string;
  problemDescription: string;
}

export interface UpdateTicketInput {
  id: string;
  assignedTo?: string | null;
  status?: TicketStatus;
}

const ALLOWED_STATUS_TRANSITIONS: Record<TicketStatus, readonly TicketStatus[]> = {
  pending: ["pending", "assigned"],
  assigned: ["assigned", "resolved"],
  resolved: ["resolved"],
};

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

  const publicTicket = toTicketPublic(ticket);
  emitTicketCreated(publicTicket);
  return publicTicket;
}

export async function getActiveTickets(): Promise<TicketPublic[]> {
  const tickets = await Ticket.find({
    status: { $in: ["pending", "assigned"] },
  }).sort({ createdAt: -1 });

  return tickets.map(toTicketPublic);
}

// Isolated lookup boundary: add email ownership verification (OTP / signed token)
// before treating this endpoint as private in production (see PROJECT.md §4.5).
export async function getTicketsByEmail(email: string): Promise<TicketPublic[]> {
  const tickets = await Ticket.find({
    email: normalizeEmail(email),
  }).sort({ createdAt: -1 });

  return tickets.map(toTicketPublic);
}

export interface CompletedTicketsReport {
  monthlyCount: number;
  tickets: TicketPublic[];
}

export async function getCompletedTicketsReport(): Promise<CompletedTicketsReport> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const [monthlyCount, tickets] = await Promise.all([
    Ticket.countDocuments({
      status: "resolved",
      completedAt: {
        $gte: startOfMonth,
        $lt: startOfNextMonth,
      },
    }),
    Ticket.find({ status: "resolved" }).sort({ completedAt: -1, updatedAt: -1 }),
  ]);

  return {
    monthlyCount,
    tickets: tickets.map(toTicketPublic),
  };
}

export async function updateTicket(input: UpdateTicketInput): Promise<TicketPublic> {
  const ticket = await Ticket.findById(input.id);
  if (!ticket) {
    throw new AppError(404, "Ticket not found", "TICKET_NOT_FOUND");
  }

  const previousAssignedTo = ticket.assignedTo;
  const previousStatus = ticket.status;

  if (input.assignedTo !== undefined) {
    ticket.assignedTo =
      input.assignedTo === null ? null : input.assignedTo.trim();
  }

  let nextStatus: TicketStatus = input.status ?? ticket.status;
  if (
    input.status === undefined &&
    input.assignedTo !== undefined &&
    input.assignedTo !== null &&
    ticket.status === "pending"
  ) {
    nextStatus = "assigned";
  }

  if (!ALLOWED_STATUS_TRANSITIONS[previousStatus].includes(nextStatus)) {
    throw new AppError(
      400,
      `Invalid status transition from ${previousStatus} to ${nextStatus}`,
      "INVALID_STATUS_TRANSITION"
    );
  }

  if (nextStatus === "assigned" && !ticket.assignedTo) {
    throw new AppError(
      400,
      "assignedTo is required when ticket status is assigned",
      "ASSIGNEE_REQUIRED"
    );
  }

  ticket.status = nextStatus;
  if (previousStatus !== "resolved" && nextStatus === "resolved") {
    ticket.completedAt = new Date();
  }

  await ticket.save();

  const publicTicket = toTicketPublic(ticket);
  emitTicketUpdated(publicTicket);
  if (ticket.assignedTo !== previousAssignedTo) {
    emitTicketAssigned(publicTicket);
  }
  if (ticket.status !== previousStatus) {
    emitTicketStatusChanged(publicTicket);
  }

  return publicTicket;
}
