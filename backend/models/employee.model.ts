import mongoose, { type Document, type Model } from "mongoose";

export interface EmployeeRecord {
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmployeePublic {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export type EmployeeDocument = Document & EmployeeRecord;

const employeeSchema = new mongoose.Schema<EmployeeRecord>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const Employee: Model<EmployeeRecord> =
  mongoose.models.Employee ||
  mongoose.model<EmployeeRecord>("Employee", employeeSchema);

export function toEmployeePublic(employee: EmployeeDocument): EmployeePublic {
  return {
    id: employee._id.toString(),
    name: employee.name,
    email: employee.email,
    createdAt: employee.createdAt,
    updatedAt: employee.updatedAt,
  };
}
