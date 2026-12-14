import { Router } from "express";
import { pool } from "../db/pool";
import { pingRedis } from "../db/redis";
import { asyncHandler } from "../lib/http";

export const healthRouter = Router();

healthRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    let database = "ok";
    try {
      await pool.query("SELECT 1");
    } catch (error) {
      database = error instanceof Error ? error.message : "unavailable";
    }

    const redis = await pingRedis();
    const ok = database === "ok" && redis === "ok";
    res.status(ok ? 200 : 503).json({
      status: ok ? "ok" : "degraded",
      database,
      redis,
    });
  })
);
