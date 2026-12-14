// Minimal stand-in for the Web API so the e2e run needs no Postgres.
import { createServer } from "node:http";

const employees = [
  { id: "id-1", employeeNumber: "EMP-0042", name: "Priya Raman", workEmail: "priya@example.com", jobTitle: "Payroll analyst", department: "Finance", managerId: null, managerName: "Tom Hargreave", startDate: "2023-03-06" },
];

createServer((req, res) => {
  res.setHeader("content-type", "application/json");
  if (req.url?.startsWith("/employees")) return res.end(JSON.stringify(employees));
  if (req.url === "/departments") return res.end(JSON.stringify([{ id: 3, name: "Finance" }]));
  res.statusCode = 404;
  res.end("{}");
}).listen(8091, "127.0.0.1");
