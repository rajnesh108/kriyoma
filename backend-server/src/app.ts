import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { ZodError } from "zod";
import { HttpError } from "./lib/http";
import { devicesRouter, zoneDevicesRouter } from "./routes/devices";
import { eventsRouter } from "./routes/events";
import { healthRouter } from "./routes/health";
import { incidentsRouter } from "./routes/incidents";
import { rulesRouter } from "./routes/rules";
import { sitesRouter } from "./routes/sites";
import { zonesRouter } from "./routes/zones";

export function buildApp() {
  const app = express();
  app.set("etag", false);
  app.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  app.use(cors({ origin: ["http://localhost:3000", "http://127.0.0.1:3000"] }));
  app.use(express.json({ limit: "1mb" }));
  app.use("/api/health", healthRouter);
  app.use("/api/sites", sitesRouter);
  app.use("/api/sites/:siteId/zones", zonesRouter);
  app.use("/api/zones/:zoneId/devices", zoneDevicesRouter);
  app.use("/api/devices", devicesRouter);
  app.use("/api/events", eventsRouter);
  app.use("/api/rules", rulesRouter);
  app.use("/api/incidents", incidentsRouter);
  app.use(errorHandler);
  return app;
}

function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (res.headersSent) return;

  if (error instanceof ZodError) {
    res.status(400).json({ error: error.issues.map((issue) => issue.message).join(" ") });
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  if (error instanceof SyntaxError) {
    res.status(400).json({ error: "Request body must be JSON." });
    return;
  }
  if (constraintOf(error) === "zones_site_id_name_key") {
    res.status(409).json({ error: "A zone with that name already exists at this site." });
    return;
  }
  if (isDatabaseDown(error)) {
    res.status(503).json({ error: "Database is unavailable. Start PostgreSQL with docker compose up -d." });
    return;
  }

  console.error(error);
  res.status(500).json({ error: "Unexpected server error" });
}

function isDatabaseDown(error: unknown): boolean {
  const code = codeOf(error);
  if (code === "ECONNREFUSED" || code === "ENOTFOUND" || code === "57P01" || code === "ETIMEDOUT") return true;
  return error instanceof Error && /ECONNREFUSED|ENOTFOUND|ETIMEDOUT/.test(error.message);
}

function codeOf(error: unknown): string {
  if (typeof error !== "object" || error === null || !("code" in error)) return "";
  return String(error.code);
}

function constraintOf(error: unknown): string {
  if (typeof error !== "object" || error === null || !("constraint" in error)) return "";
  return String(error.constraint);
}
