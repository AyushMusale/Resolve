import mongoose, { type Document, type Model } from "mongoose";

export const TICKET_STATUSES = ["pending", "assigned", "resolved"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export interface TicketRecord {
  name: string;
  email: string;
  problemDescription: string;
  assignedTo: string | null;
  status: TicketStatus;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type TicketDocument = Document & TicketRecord;

const ticketSchema = new mongoose.Schema<TicketRecord>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    problemDescription: {
      type: String,
      required: true,
      trim: true,
    },
    assignedTo: {
      type: String,
      default: null,
      trim: true,
    },
    status: {
      type: String,
      enum: TICKET_STATUSES,
      default: "pending",
      required: true,
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const Ticket: Model<TicketRecord> =
  mongoose.models.Ticket || mongoose.model<TicketRecord>("Ticket", ticketSchema);
