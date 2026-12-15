import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { createClient } from "redis";
import { config } from "../src/config";
import { publishEvent, scheduleStreamRemoval } from "../src/services/stream";

const STREAM = "kriyoma:events";
const clients: Array<ReturnType<typeof createClient>> = [];

after(async () => {
  for (const client of clients) {
    if (client.isOpen) await client.quit();
  }
});

describe("stream removal", () => {
  it("deletes a stream id after the removal delay", async () => {
    const streamId = await publishEvent("11111111-1111-4111-8111-111111111111");
    const client = createClient({
      url: config.redisUrl,
      socket: { reconnectStrategy: () => false },
    });
    client.on("error", () => undefined);
    clients.push(client);
    await client.connect();

    const before = await client.xRange(STREAM, streamId, streamId);
    assert.equal(before.length, 1);

    scheduleStreamRemoval(streamId, 150);
    await new Promise((resolve) => setTimeout(resolve, 400));

    const afterRemoval = await client.xRange(STREAM, streamId, streamId);
    assert.equal(afterRemoval.length, 0);
  });
});
