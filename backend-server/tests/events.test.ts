import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { buildApp } from "../src/app";
import { pool } from "../src/db/pool";
import { migrate } from "../src/db/migrate";
import { deleteSite } from "../src/db/sites";

interface SiteBody {
  id: string;
  name: string;
}

interface ZoneBody {
  id: string;
  siteId: string;
  name: string;
}

interface DeviceBody {
  id: string;
  kind: string;
  name: string;
}

interface EventBody {
  id: string;
  eventType: string;
  payload: { label?: string };
  device: { id: string; kind: string };
  zone: { id: string; name: string };
  site: { id: string; name: string };
}

let server: Server;
let baseUrl: string;
const siteIds: string[] = [];

before(async () => {
  await migrate();
  const app = buildApp();
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("Test server did not bind to a port");
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  for (const id of siteIds) await deleteSite(id);
  if (server) {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  await pool.end();
});

async function api(method: string, path: string, body?: unknown): Promise<{ status: number; json: unknown }> {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, json: text ? JSON.parse(text) : null };
}

describe("event store", () => {
  it("reports postgres, pgvector, and redis as healthy", async () => {
    const health = await api("GET", "/api/health");
    assert.equal(health.status, 200);
    assert.deepEqual(health.json, { status: "ok", database: "ok", redis: "ok" });

    const extension = await pool.query<{ extname: string }>(
      "SELECT extname FROM pg_extension WHERE extname = 'vector'"
    );
    assert.equal(extension.rows[0]?.extname, "vector");
  });

  it("stores a camera event and lists it by zone", async () => {
    const site = await api("POST", "/api/sites", { name: `V1 Test ${Date.now()}` });
    assert.equal(site.status, 201);
    const createdSiteId = (site.json as SiteBody).id;
    siteIds.push(createdSiteId);
    const siteId = createdSiteId;

    const zone = await api("POST", `/api/sites/${siteId}/zones`, { name: "Entrance" });
    assert.equal(zone.status, 201);
    const zoneId = (zone.json as ZoneBody).id;

    const device = await api("POST", `/api/zones/${zoneId}/devices`, {
      name: "Entrance Camera",
      kind: "camera",
    });
    assert.equal(device.status, 201);
    const deviceId = (device.json as DeviceBody).id;
    assert.equal((device.json as DeviceBody).kind, "camera");

    const occurredAt = "2026-12-10T16:20:00.000Z";
    const created = await api("POST", "/api/events", {
      deviceId,
      eventType: "camera.detection",
      occurredAt,
      payload: { label: "person", confidence: 0.93 },
    });
    assert.equal(created.status, 201);
    const event = created.json as EventBody;
    assert.equal(event.eventType, "camera.detection");
    assert.equal(event.payload.label, "person");
    assert.equal(event.device.id, deviceId);
    assert.equal(event.zone.name, "Entrance");
    assert.equal(event.site.id, siteId);

    const listed = await api("GET", `/api/events?zoneId=${zoneId}`);
    assert.equal(listed.status, 200);
    const events = listed.json as EventBody[];
    assert.equal(events.length, 1);
    assert.equal(events[0].id, event.id);

    const otherZone = await api("GET", "/api/events?zoneId=22222222-2222-4222-8222-222222222222");
    assert.equal(otherZone.status, 200);
    assert.deepEqual(otherZone.json, []);
  });

  it("rejects an unknown device and a duplicate zone name", async () => {
    const missing = await api("POST", "/api/events", {
      deviceId: "33333333-3333-4333-8333-333333333333",
      eventType: "sensor.motion",
      payload: { motion: true },
    });
    assert.equal(missing.status, 404);

    const site = await api("POST", "/api/sites", { name: `V1 Duplicate ${Date.now()}` });
    assert.equal(site.status, 201);
    const siteId = (site.json as SiteBody).id;
    siteIds.push(siteId);
    const zone = await api("POST", `/api/sites/${siteId}/zones`, { name: "Entrance" });
    assert.equal(zone.status, 201);

    const duplicate = await api("POST", `/api/sites/${siteId}/zones`, { name: "Entrance" });
    assert.equal(duplicate.status, 409);

    const badKind = await api("POST", `/api/zones/not-a-uuid/devices`, { name: "Mic", kind: "microphone" });
    assert.equal(badKind.status, 400);
  });
});
