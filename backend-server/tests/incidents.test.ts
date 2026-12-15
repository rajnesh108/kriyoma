import assert from "node:assert/strict";
import type { Server } from "node:http";
import { after, before, describe, it } from "node:test";
import { buildApp } from "../src/app";
import { pool } from "../src/db/pool";
import { migrate } from "../src/db/migrate";
import { deleteSite } from "../src/db/sites";
import { correlateEvent } from "../src/services/correlate";
import { startEventConsumer, stopEventConsumer } from "../src/services/stream";

interface SiteBody {
  id: string;
}

interface ZoneBody {
  id: string;
}

interface DeviceBody {
  id: string;
}

interface IncidentBody {
  id: string;
  eventCount: number;
  zone: { id: string };
  events: Array<{ eventType: string }>;
}

let server: Server;
let baseUrl: string;
const siteIds: string[] = [];

before(async () => {
  await migrate();
  await startEventConsumer();
  const app = buildApp();
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("Test server did not bind to a port");
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await stopEventConsumer();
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

async function waitFor(zoneId: string, ready: (rows: IncidentBody[]) => boolean): Promise<IncidentBody[]> {
  const deadline = Date.now() + 8000;
  let last: IncidentBody[] = [];
  while (Date.now() < deadline) {
    const listed = await api("GET", `/api/incidents?zoneId=${zoneId}`);
    assert.equal(listed.status, 200);
    last = listed.json as IncidentBody[];
    if (ready(last)) return last;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`Incidents for ${zoneId} were not ready: ${JSON.stringify(last)}`);
}

describe("incidents", () => {
  it("opens one incident per zone when motion and high temperature arrive together", async () => {
    const site = await api("POST", "/api/sites", { name: `V2 Test ${Date.now()}` });
    assert.equal(site.status, 201);
    const siteId = (site.json as SiteBody).id;
    siteIds.push(siteId);

    const entrance = await api("POST", `/api/sites/${siteId}/zones`, { name: "Entrance" });
    const yard = await api("POST", `/api/sites/${siteId}/zones`, { name: "Yard" });
    assert.equal(entrance.status, 201);
    assert.equal(yard.status, 201);
    const entranceId = (entrance.json as ZoneBody).id;
    const yardId = (yard.json as ZoneBody).id;

    const entranceSensor = await api("POST", `/api/zones/${entranceId}/devices`, {
      name: "Entrance Climate",
      kind: "sensor",
    });
    const yardSensor = await api("POST", `/api/zones/${yardId}/devices`, {
      name: "Yard Climate",
      kind: "sensor",
    });
    const entranceDeviceId = (entranceSensor.json as DeviceBody).id;
    const yardDeviceId = (yardSensor.json as DeviceBody).id;

    const occurredAt = "2026-12-14T14:30:00.000Z";
    const soonAfter = "2026-12-14T14:30:05.000Z";
    await postReading(entranceDeviceId, 31.4, occurredAt);
    await postMotion(entranceDeviceId, soonAfter);

    const entranceIncidents = await waitFor(entranceId, (rows) => rows.length === 1 && rows[0].eventCount === 2);
    const detail = await api("GET", `/api/incidents/${entranceIncidents[0].id}`);
    assert.equal(detail.status, 200);
    const events = (detail.json as IncidentBody).events.map((event) => event.eventType).sort();
    assert.deepEqual(events, ["sensor.motion", "sensor.reading"]);

    await postReading(yardDeviceId, 31.4, occurredAt);
    await postMotion(yardDeviceId, soonAfter);
    const yardIncidents = await waitFor(yardId, (rows) => rows.length === 1 && rows[0].eventCount === 2);
    assert.notEqual(yardIncidents[0].id, entranceIncidents[0].id);

    const cool = await postReading(entranceDeviceId, 20, "2026-12-14T14:30:02.000Z");
    assert.equal(await correlateEvent(cool), null);
    const unchanged = await api("GET", `/api/incidents?zoneId=${entranceId}`);
    assert.equal((unchanged.json as IncidentBody[])[0].eventCount, 2);

    await postReading(entranceDeviceId, 33, "2026-12-14T14:32:30.000Z");
    const split = await waitFor(entranceId, (rows) => rows.length === 2);
    assert.equal(split.filter((incident) => incident.eventCount === 2).length, 1);
    assert.equal(split.filter((incident) => incident.eventCount === 1).length, 1);
  });
});

async function postReading(deviceId: string, temperatureC: number, occurredAt: string): Promise<string> {
  const created = await api("POST", "/api/events", {
    deviceId,
    eventType: "sensor.reading",
    occurredAt,
    payload: { temperatureC },
  });
  assert.equal(created.status, 201);
  return (created.json as { id: string }).id;
}

async function postMotion(deviceId: string, occurredAt: string): Promise<void> {
  const created = await api("POST", "/api/events", {
    deviceId,
    eventType: "sensor.motion",
    occurredAt,
    payload: { motion: true },
  });
  assert.equal(created.status, 201);
}
