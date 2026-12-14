import { randomUUID } from "crypto";
import { pool } from "./pool";
import type { Site } from "../types";

interface SiteRow {
  id: string;
  name: string;
  created_at: Date | string;
}

function mapSite(row: SiteRow): Site {
  return {
    id: row.id,
    name: row.name,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function insertSite(name: string): Promise<Site> {
  const id = randomUUID();
  const result = await pool.query<SiteRow>(
    `INSERT INTO sites (id, name) VALUES ($1, $2) RETURNING id, name, created_at`,
    [id, name]
  );
  return mapSite(result.rows[0]);
}

export async function listSites(): Promise<Site[]> {
  const result = await pool.query<SiteRow>(
    `SELECT id, name, created_at FROM sites ORDER BY created_at ASC, name ASC`
  );
  return result.rows.map(mapSite);
}

export async function getSite(id: string): Promise<Site | null> {
  const result = await pool.query<SiteRow>(
    `SELECT id, name, created_at FROM sites WHERE id = $1`,
    [id]
  );
  return result.rows[0] ? mapSite(result.rows[0]) : null;
}

export async function deleteSite(id: string): Promise<void> {
  await pool.query(`DELETE FROM sites WHERE id = $1`, [id]);
}
