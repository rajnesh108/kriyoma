import { randomUUID } from "crypto";
import { pool } from "./pool";
import type { Zone } from "../types";

interface ZoneRow {
  id: string;
  site_id: string;
  name: string;
  created_at: Date | string;
}

function mapZone(row: ZoneRow): Zone {
  return {
    id: row.id,
    siteId: row.site_id,
    name: row.name,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function insertZone(siteId: string, name: string): Promise<Zone> {
  const id = randomUUID();
  const result = await pool.query<ZoneRow>(
    `INSERT INTO zones (id, site_id, name) VALUES ($1, $2, $3)
     RETURNING id, site_id, name, created_at`,
    [id, siteId, name]
  );
  return mapZone(result.rows[0]);
}

export async function listZones(siteId: string): Promise<Zone[]> {
  const result = await pool.query<ZoneRow>(
    `SELECT id, site_id, name, created_at
     FROM zones
     WHERE site_id = $1
     ORDER BY created_at ASC, name ASC`,
    [siteId]
  );
  return result.rows.map(mapZone);
}

export async function getZone(id: string): Promise<Zone | null> {
  const result = await pool.query<ZoneRow>(
    `SELECT id, site_id, name, created_at FROM zones WHERE id = $1`,
    [id]
  );
  return result.rows[0] ? mapZone(result.rows[0]) : null;
}
