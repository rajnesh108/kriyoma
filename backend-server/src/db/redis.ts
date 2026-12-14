import { createClient } from "redis";
import { config } from "../config";

export async function pingRedis(): Promise<string> {
  const client = createClient({
    url: config.redisUrl,
    socket: {
      connectTimeout: 2000,
      reconnectStrategy: () => false,
    },
  });
  client.on("error", () => undefined);

  try {
    await client.connect();
    const reply = await client.ping();
    return reply === "PONG" ? "ok" : String(reply);
  } catch (error) {
    return error instanceof Error ? error.message : "unavailable";
  } finally {
    if (client.isOpen) {
      await client.quit().catch(() => {
        client.disconnect();
      });
    }
  }
}
