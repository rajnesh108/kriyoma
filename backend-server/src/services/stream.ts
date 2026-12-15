import { createClient } from "redis";
import { config } from "../config";
import { correlateEvent } from "./correlate";

const STREAM = "kriyoma:events";
const GROUP = "kriyoma-correlator";

type StreamRead = Array<{
  name: string;
  messages: Array<{ id: string; message: Record<string, string> }>;
}> | null;

type Redis = ReturnType<typeof createClient>;

let consumer: Redis | null = null;
let loop: Promise<void> | null = null;
let stopRequested = false;
const removalTimers = new Set<ReturnType<typeof setTimeout>>();

function createRedisClient(): Redis {
  const client = createClient({
    url: config.redisUrl,
    socket: { reconnectStrategy: () => false },
  });
  client.on("error", () => undefined);
  return client;
}

export async function publishEvent(eventId: string): Promise<string> {
  const client = createRedisClient();
  await client.connect();
  try {
    return await client.xAdd(STREAM, "*", { eventId });
  } finally {
    if (client.isOpen) await client.quit();
  }
}

export async function startEventConsumer(): Promise<void> {
  if (consumer) return;
  stopRequested = false;
  consumer = createRedisClient();
  await consumer.connect();
  try {
    await consumer.xGroupCreate(STREAM, GROUP, "$", { MKSTREAM: true });
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes("BUSYGROUP")) throw error;
  }
  loop = consume();
}

async function consume(): Promise<void> {
  const name = `api-${process.pid}`;
  while (!stopRequested && consumer?.isOpen) {
    let rows: StreamRead = null;
    try {
      rows = (await consumer.xReadGroup(GROUP, name, [{ key: STREAM, id: ">" }], {
        COUNT: 10,
        BLOCK: 1000,
      })) as StreamRead;
    } catch (error) {
      if (stopRequested || !consumer?.isOpen) return;
      console.error(error);
      await delay(500);
      continue;
    }
    if (!rows) continue;
    for (const stream of rows) {
      for (const message of stream.messages) {
        const eventId = message.message.eventId;
        try {
          if (eventId) await correlateEvent(eventId);
          await consumer.xAck(STREAM, GROUP, message.id);
          scheduleStreamRemoval(message.id);
        } catch (error) {
          console.error(error);
        }
      }
    }
  }
}

export function scheduleStreamRemoval(
  messageId: string,
  delayMs = config.correlationWindowSeconds * 1000
): void {
  const timer = setTimeout(() => {
    removalTimers.delete(timer);
    void deleteStreamMessage(messageId);
  }, delayMs);
  removalTimers.add(timer);
}

async function deleteStreamMessage(messageId: string): Promise<void> {
  const client = createRedisClient();
  try {
    await client.connect();
    await client.xDel(STREAM, messageId);
  } catch (error) {
    console.error(error);
  } finally {
    if (client.isOpen) await client.quit();
  }
}

export async function stopEventConsumer(): Promise<void> {
  stopRequested = true;
  for (const timer of removalTimers) clearTimeout(timer);
  removalTimers.clear();
  const current = consumer;
  if (current?.isOpen) current.disconnect();
  try {
    await loop;
  } catch (error) {
    if (!stopRequested) console.error(error);
  }
  consumer = null;
  loop = null;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
