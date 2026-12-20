import assert from "node:assert/strict";
import http from "node:http";
import { after, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import { Employee } from "../models/employee.model.js";
import { ACCESS_TOKEN_COOKIE, signAccessToken } from "../service/token.service.js";

process.env.NODE_ENV = "test";
process.env.CLIENT_ORIGIN = "http://localhost:5173";
process.env.JWT_ACCESS_SECRET = "test-access-secret-key-at-least-32-chars!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-key-at-least-32-chars!";

describe("GET /employees", () => {
  let server: http.Server;
  let baseUrl: string;

  const originalFind = Employee.find;

  before(async () => {
    const now = new Date("2026-12-20T12:00:00.000Z");
    const docs = [
      {
        _id: new mongoose.Types.ObjectId(),
        name: "Ankit Verma",
        email: "ankit.verma@company.xyz",
        createdAt: now,
        updatedAt: now,
      },
      {
        _id: new mongoose.Types.ObjectId(),
        name: "Priya Deshmukh",
        email: "priya.deshmukh@company.xyz",
        createdAt: now,
        updatedAt: now,
      },
      {
        _id: new mongoose.Types.ObjectId(),
        name: "Rohan Kulkarni",
        email: "rohan.kulkarni@company.xyz",
        createdAt: now,
        updatedAt: now,
      },
    ];

    Employee.find = ((filter: { $or?: Array<{ name?: RegExp; email?: RegExp }> }) => {
      const matched = filter.$or
        ? docs.filter((doc) =>
            filter.$or!.some((clause) => {
              if (clause.name) return clause.name.test(doc.name);
              if (clause.email) return clause.email.test(doc.email);
              return false;
            })
          )
        : docs;
      return {
        sort: () => ({
          limit: async () => matched,
        }),
      };
    }) as unknown as typeof Employee.find;

    const app = createApp();
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Unexpected server address");
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    Employee.find = originalFind;
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  });

  function adminCookie(): string {
    const token = signAccessToken({
      id: "admin-1",
      email: "admin@company.xyz",
      role: "admin",
    });
    return `${ACCESS_TOKEN_COOKIE}=${token}`;
  }

  it("rejects unauthenticated requests", async () => {
    const res = await fetch(`${baseUrl}/employees`);
    assert.equal(res.status, 401);
  });

  it("returns all employees and filters safely by name or email", async () => {
    const allRes = await fetch(`${baseUrl}/employees`, {
      headers: { cookie: adminCookie() },
    });
    assert.equal(allRes.status, 200);
    const allBody = (await allRes.json()) as {
      success: boolean;
      employees: Array<{ name: string; email: string }>;
    };
    assert.equal(allBody.success, true);
    assert.equal(allBody.employees.length, 3);

    const searchRes = await fetch(`${baseUrl}/employees?q=priya`, {
      headers: { cookie: adminCookie() },
    });
    assert.equal(searchRes.status, 200);
    const searchBody = (await searchRes.json()) as {
      employees: Array<{ name: string }>;
    };
    assert.deepEqual(
      searchBody.employees.map((e) => e.name),
      ["Priya Deshmukh"]
    );

    const emailRes = await fetch(`${baseUrl}/employees?q=rohan.kulkarni`, {
      headers: { cookie: adminCookie() },
    });
    assert.equal(emailRes.status, 200);
    const emailBody = (await emailRes.json()) as {
      employees: Array<{ name: string }>;
    };
    assert.deepEqual(
      emailBody.employees.map((e) => e.name),
      ["Rohan Kulkarni"]
    );

    // Regex metacharacters must be treated literally (no crash or match-all).
    const regexRes = await fetch(`${baseUrl}/employees?q=${encodeURIComponent(".*")}`, {
      headers: { cookie: adminCookie() },
    });
    assert.equal(regexRes.status, 200);
    const regexBody = (await regexRes.json()) as {
      employees: Array<{ name: string }>;
    };
    assert.equal(regexBody.employees.length, 0);
  });
});
