const baseUrl = (process.env.API_URL || "http://127.0.0.1:4100").replace(/\/$/, "");

interface Named {
  id: string;
  name: string;
  kind?: string;
}

async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  const parsed: unknown = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const message =
      parsed && typeof parsed === "object" && parsed !== null && "error" in parsed
        ? String(parsed.error)
        : text;
    throw new Error(`${method} ${path} failed (${response.status}): ${message}`);
  }
  return parsed as T;
}

async function findOrCreate<T extends Named>(
  listPath: string,
  createPath: string,
  body: Record<string, string>,
  label: string
): Promise<T> {
  const existing = await api<T[]>("GET", listPath);
  const found = existing.find((item) => item.name === body.name && (body.kind === undefined || item.kind === body.kind));
  if (found) {
    console.log(`${label} already exists: ${found.name} ${found.id}`);
    return found;
  }
  const created = await api<T>("POST", createPath, body);
  console.log(`created ${label}: ${created.name} ${created.id}`);
  return created;
}

async function main(): Promise<void> {
  const health = await api<{ status: string }>("GET", "/api/health").catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("fetch failed") || message.includes("ECONNREFUSED")) {
      throw new Error(`API is not running at ${baseUrl}. Start it with npm run dev:api.`);
    }
    throw error;
  });
  if (health.status !== "ok") {
    throw new Error(`API health is ${health.status}. Start Postgres and Redis with docker compose up -d.`);
  }

  const site = await findOrCreate<Named>("/api/sites", "/api/sites", { name: "North Gate" }, "site");
  const zone = await findOrCreate<Named>(
    `/api/sites/${site.id}/zones`,
    `/api/sites/${site.id}/zones`,
    { name: "Entrance" },
    "zone"
  );
  const camera = await findOrCreate<Named>(
    `/api/zones/${zone.id}/devices`,
    `/api/zones/${zone.id}/devices`,
    { name: "Entrance Camera", kind: "camera" },
    "device"
  );
  const climate = await findOrCreate<Named>(
    `/api/zones/${zone.id}/devices`,
    `/api/zones/${zone.id}/devices`,
    { name: "Entrance Climate", kind: "sensor" },
    "device"
  );
  const microphone = await findOrCreate<Named>(
    `/api/zones/${zone.id}/devices`,
    `/api/zones/${zone.id}/devices`,
    { name: "Entrance Microphone", kind: "microphone" },
    "device"
  );

  const occurredAt = new Date().toISOString();
  const samples = [
    {
      deviceId: camera.id,
      eventType: "camera.detection",
      occurredAt,
      payload: { label: "person", confidence: 0.93, activity: "standing" },
    },
    {
      deviceId: climate.id,
      eventType: "sensor.reading",
      occurredAt,
      payload: { temperatureC: 31.4, humidityPct: 62 },
    },
    {
      deviceId: climate.id,
      eventType: "sensor.motion",
      occurredAt,
      payload: { motion: true },
    },
    {
      deviceId: microphone.id,
      eventType: "acoustic.detection",
      occurredAt,
      payload: { label: "impact", levelDb: 78 },
    },
  ];

  for (const sample of samples) {
    const event = await api<{ id: string; eventType: string }>("POST", "/api/events", sample);
    console.log(`posted ${event.eventType} ${event.id}`);
  }

  const events = await api<unknown[]>(`GET`, `/api/events?zoneId=${zone.id}&limit=4`);
  console.log(`latest events in Entrance: ${events.length}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
