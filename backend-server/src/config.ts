import dotenv from "dotenv";
import path from "path";

const repoRoot = path.resolve(__dirname, "../..");
dotenv.config({ path: path.join(repoRoot, ".env") });

function intEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name];
  const value = raw === undefined || raw.trim() === "" ? fallback : Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer from ${min} to ${max}`);
  }
  return value;
}

export const config = {
  repoRoot,
  port: intEnv("PORT", 4100, 1, 65535),
  databaseUrl:
    process.env.DATABASE_URL?.trim() || "postgresql://kriyoma:kriyoma@localhost:5433/kriyoma",
  redisUrl: process.env.REDIS_URL?.trim() || "redis://localhost:6379",
  correlationWindowSeconds: intEnv("CORRELATION_WINDOW_SECONDS", 30, 1, 3600),
};
