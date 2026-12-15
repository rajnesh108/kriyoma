import { randomUUID } from "crypto";
import { pool } from "./pool";
import { getEvent } from "./events";
import type { EventItem, Incident } from "../types";

interface IncidentRow {
  id: string;
  status: "open" | "closed";
  opened_at: Date | string;
  closed_at: Date | string | null;
  event_count: number | string;
  zone_id: string;
  zone_name: string;
  site_id: string;
  site_name: string;
}

function mapIncident(row: IncidentRow, events: EventItem[]): Incident {
  return {
    id: row.id,
    status: row.status,
    openedAt: new Date(row.opened_at).toISOString(),
    closedAt: row.closed_at ? new Date(row.closed_at).toISOString() : null,
    eventCount: Number(row.event_count),
    zone: { id: row.zone_id, name: row.zone_name },
    site: { id: row.site_id, name: row.site_name },
    events,
  };
}

const incidentSelect = `
  SELECT i.id, i.status, i.opened_at, i.closed_at,
         COUNT(ie.event_id)::int AS event_count,
         z.id AS zone_id, z.name AS zone_name,
         s.id AS site_id, s.name AS site_name
  FROM incidents i
  JOIN zones z ON z.id = i.zone_id
  JOIN sites s ON s.id = z.site_id
  LEFT JOIN incident_events ie ON ie.incident_id = i.id
`;

const incidentGroup = `
  GROUP BY i.id, z.id, s.id
`;

export async function incidentIdForEvent(eventId: string): Promise<string | null> {
  const result = await pool.query<{ incident_id: string }>(
    `SELECT incident_id FROM incident_events WHERE event_id = $1`,
    [eventId]
  );
  return result.rows[0]?.incident_id ?? null;
}

export async function findOpenIncident(zoneId: string, from: string, to: string): Promise<string | null> {
  const result = await pool.query<{ id: string }>(
    `SELECT i.id
     FROM incidents i
     JOIN incident_events ie ON ie.incident_id = i.id
     JOIN events e ON e.id = ie.event_id
     WHERE i.zone_id = $1
       AND i.status = 'open'
     GROUP BY i.id
     HAVING MAX(e.occurred_at) BETWEEN $2 AND $3
     ORDER BY MAX(e.occurred_at) DESC
     LIMIT 1`,
    [zoneId, from, to]
  );
  return result.rows[0]?.id ?? null;
}

export async function createIncident(zoneId: string, openedAt: string, eventId: string): Promise<string> {
  const id = randomUUID();
  await pool.query(
    `INSERT INTO incidents (id, zone_id, status, opened_at) VALUES ($1, $2, 'open', $3)`,
    [id, zoneId, openedAt]
  );
  await pool.query(`INSERT INTO incident_events (incident_id, event_id) VALUES ($1, $2)`, [id, eventId]);
  return id;
}

export async function attachEvent(incidentId: string, eventId: string): Promise<void> {
  await pool.query(
    `INSERT INTO incident_events (incident_id, event_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [incidentId, eventId]
  );
}

export async function listIncidents(filter: {
  siteId?: string;
  zoneId?: string;
  status?: "open" | "closed";
}): Promise<Incident[]> {
  const result = await pool.query<IncidentRow>(
    `${incidentSelect}
     WHERE ($1::uuid IS NULL OR s.id = $1)
       AND ($2::uuid IS NULL OR z.id = $2)
       AND ($3::text IS NULL OR i.status = $3)
     ${incidentGroup}
     ORDER BY i.opened_at DESC, i.id DESC`,
    [filter.siteId ?? null, filter.zoneId ?? null, filter.status ?? null]
  );
  return result.rows.map((row) => mapIncident(row, []));
}

export async function getIncident(id: string): Promise<Incident | null> {
  const result = await pool.query<IncidentRow>(`${incidentSelect} WHERE i.id = $1 ${incidentGroup}`, [id]);
  const row = result.rows[0];
  if (!row) return null;
  const linked = await pool.query<{ event_id: string }>(
    `SELECT event_id
     FROM incident_events ie
     JOIN events e ON e.id = ie.event_id
     WHERE ie.incident_id = $1
     ORDER BY e.occurred_at ASC, e.id ASC`,
    [id]
  );
  const events: EventItem[] = [];
  for (const link of linked.rows) {
    const event = await getEvent(link.event_id);
    if (event) events.push(event);
  }
  return mapIncident(row, events);
}
