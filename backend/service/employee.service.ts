import {
  Employee,
  toEmployeePublic,
  type EmployeePublic,
} from "../models/employee.model.js";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function getEmployees(search?: string): Promise<EmployeePublic[]> {
  const trimmed = search?.trim();
  const filter = trimmed
    ? {
        $or: [
          { name: new RegExp(escapeRegExp(trimmed), "i") },
          { email: new RegExp(escapeRegExp(trimmed), "i") },
        ],
      }
    : {};

  const employees = await Employee.find(filter).sort({ name: 1 }).limit(50);
  return employees.map(toEmployeePublic);
}
