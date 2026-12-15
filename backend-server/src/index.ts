import { buildApp } from "./app";
import { config } from "./config";
import { migrate } from "./db/migrate";
import { pool } from "./db/pool";
import { startEventConsumer, stopEventConsumer } from "./services/stream";

async function main(): Promise<void> {
  await migrate();
  await startEventConsumer();
  const app = buildApp();
  app.listen(config.port, () => {
    console.log(`API listening on http://localhost:${config.port}`);
    console.log(`Database: ${databaseTarget(config.databaseUrl)}`);
    console.log(`Redis: ${config.redisUrl}`);
    console.log(`Incidents: same zone, ${config.correlationWindowSeconds}s window`);
  });
}

let stopping = false;

async function shutdown(): Promise<void> {
  if (stopping) return;
  stopping = true;
  try {
    await stopEventConsumer();
    await pool.end();
  } catch (error) {
    console.error(error);
  } finally {
    process.exit(0);
  }
}

process.once("SIGINT", () => {
  void shutdown();
});
process.once("SIGTERM", () => {
  void shutdown();
});

function databaseTarget(url: string): string {
  try {
    const parsed = new URL(url);
    const port = parsed.port || "5432";
    return `${parsed.hostname}:${port}${parsed.pathname}`;
  } catch {
    return "configured";
  }
}

main().catch(async (error) => {
  console.error(error);
  await stopEventConsumer();
  await pool.end();
  process.exit(1);
});
