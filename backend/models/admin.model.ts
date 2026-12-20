import mongoose, { type Document, type Model } from "mongoose";

export type AdminRole = "admin";

export interface AdminRecord {
  email: string;
  passwordHash: string;
  role: AdminRole;
  refreshTokenHash: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminPublic {
  id: string;
  email: string;
  role: AdminRole;
  createdAt: Date;
  updatedAt: Date;
}

export type AdminDocument = Document & AdminRecord;

const adminSchema = new mongoose.Schema<AdminRecord>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ["admin"],
      default: "admin",
      required: true,
    },
    refreshTokenHash: {
      type: String,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const Admin: Model<AdminRecord> =
  mongoose.models.Admin || mongoose.model<AdminRecord>("Admin", adminSchema);

export function toAdminPublic(admin: AdminDocument): AdminPublic {
  return {
    id: admin._id.toString(),
    email: admin.email,
    role: admin.role,
    createdAt: admin.createdAt,
    updatedAt: admin.updatedAt,
  };
}
