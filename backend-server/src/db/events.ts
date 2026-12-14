import { randomUUID } from "crypto";
import { pool } from "./pool";
import type { DeviceKind, EventItem } from "../types";

interface EventRow {
  id: string;
  event_type: string;
  payload: Record<string, unknown>;
  occurred_at: Date | string;
  created_at: Date | string;
  device_id: string;
  device_name: string;
  device_kind: DeviceKind;
  zone_id: string;
  zone_name: string;
  site_id: string;
  site_name: string;
}

function mapEvent(row: EventRow): EventItem {
  return {
    id: row.id,
    eventType: row.event_type,
    payload: row.payload ?? {},
    occurredAt: new Date(row.occurred_at).toISOString(),
    createdAt: new Date(row.created_at).toISOString(),
    device: {
      id: row.device_id,
      name: row.device_name,
      kind: row.device_kind,
    },
    zone: {
      id: row.zone_id,
      name: row.zone_name,
    },
    site: {
      id: row.site_id,
      name: row.site_name,
    },
  };
}

const eventSelect = `
  SELECT e.id, e.event_type, e.payload, e.occurred_at, e.created_at,
         d.id AS device_id, d.name AS device_name, d.kind AS device_kind,
         z.id AS zone_id, z.name AS zone_name,
         s.id AS site_id, s.name AS site_name
  FROM events e
  JOIN devices d ON d.id = e.device_id
  JOIN zones z ON z.id = d.zone_id
  JOIN sites s ON s.id = z.site_id
`;

export async function insertEvent(input: {
  deviceId: string;
  eventType: string;
  payload: Record<string, unknown>;
  occurredAt: string;
}): Promise<EventItem> {
  const id = randomUUID();
  await pool.query(
    `INSERT INTO events (id, device_id, event_type, payload, occurred_at)
     VALUES ($1, $2, $3, $4::jsonb, $5)`,
    [id, input.deviceId, input.eventType, JSON.stringify(input.payload), input.occurredAt]
  );
  const created = await getEvent(id);
  if (!created) throw new Error("Event was not saved");
  return created;
}

export async function getEvent(id: string): Promise<EventItem | null> {
  const result = await pool.query<EventRow>(`${eventSelect} WHERE e.id = $1`, [id]);
  return result.rows[0] ? mapEvent(result.rows[0]) : null;
}

export async function listEvents(filter: {
  siteId?: string;
  zoneId?: string;
  deviceId?: string;
  limit: number;
}): Promise<EventItem[]> {
  const result = await pool.query<EventRow>(
    `${eventSelect}
     WHERE ($1::uuid IS NULL OR s.id = $1)
       AND ($2::uuid IS NULL OR z.id = $2)
       AND ($3::uuid IS NULL OR d.id = $3)
     ORDER BY e.occurred_at DESC, e.id DESC
     LIMIT $4`,
    [filter.siteId ?? null, filter.zoneId ?? null, filter.deviceId ?? null, filter.limit]
  );
  return result.rows.map(mapEvent);
}
