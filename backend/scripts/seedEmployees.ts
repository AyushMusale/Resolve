import "dotenv/config";
import { connectDatabase, disconnectDatabase } from "../db/connect.js";
import { Employee } from "../models/employee.model.js";

const SEED_EMPLOYEES = [
  { name: "Rohan Kulkarni", email: "rohan.kulkarni@company.xyz" },
  { name: "Priya Deshmukh", email: "priya.deshmukh@company.xyz" },
  { name: "Ankit Verma", email: "ankit.verma@company.xyz" },
  { name: "Meera Nair", email: "meera.nair@company.xyz" },
  { name: "Siddharth Joshi", email: "siddharth.joshi@company.xyz" },
  { name: "Kavita Rao", email: "kavita.rao@company.xyz" },
];

async function seedEmployees(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI is required");
  }

  await connectDatabase(mongoUri);

  for (const employee of SEED_EMPLOYEES) {
    await Employee.findOneAndUpdate(
      { email: employee.email.toLowerCase() },
      { $set: { name: employee.name, email: employee.email.toLowerCase() } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    console.log(`Seeded employee: ${employee.name} <${employee.email}>`);
  }

  console.log(`Total seeded: ${SEED_EMPLOYEES.length} employees`);
}

seedEmployees()
  .catch((error) => {
    console.error("Employee seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
