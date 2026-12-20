import type { Request, Response } from "express";
import { getEmployees } from "../../service/employee.service.js";

export async function getEmployeesHandler(
  _req: Request,
  res: Response
): Promise<void> {
  const search = res.locals.employeeSearch as string | undefined;
  const employees = await getEmployees(search);
  res.status(200).json({
    success: true,
    message: "Employees fetched successfully",
    employees,
  });
}
