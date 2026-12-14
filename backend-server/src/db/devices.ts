import { randomUUID } from "crypto";
import { pool } from "./pool";
import type { Device, DeviceKind } from "../types";

interface DeviceRow {
  id: string;
  zone_id: string;
  site_id: string;
  name: string;
  kind: DeviceKind;
  created_at: Date | string;
}

function mapDevice(row: DeviceRow): Device {
  return {
    id: row.id,
    zoneId: row.zone_id,
    siteId: row.site_id,
    name: row.name,
    kind: row.kind,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

const deviceSelect = `
  SELECT d.id, d.zone_id, z.site_id, d.name, d.kind, d.created_at
  FROM devices d
  JOIN zones z ON z.id = d.zone_id
`;

export async function insertDevice(zoneId: string, name: string, kind: DeviceKind): Promise<Device> {
  const id = randomUUID();
  await pool.query(`INSERT INTO devices (id, zone_id, name, kind) VALUES ($1, $2, $3, $4)`, [
    id,
    zoneId,
    name,
    kind,
  ]);
  const created = await getDevice(id);
  if (!created) throw new Error("Device was not saved");
  return created;
}

export async function getDevice(id: string): Promise<Device | null> {
  const result = await pool.query<DeviceRow>(`${deviceSelect} WHERE d.id = $1`, [id]);
  return result.rows[0] ? mapDevice(result.rows[0]) : null;
}

export async function listDevices(filter: { siteId?: string; zoneId?: string }): Promise<Device[]> {
  const result = await pool.query<DeviceRow>(
    `${deviceSelect}
     WHERE ($1::uuid IS NULL OR z.site_id = $1)
       AND ($2::uuid IS NULL OR d.zone_id = $2)
     ORDER BY d.created_at ASC, d.name ASC`,
    [filter.siteId ?? null, filter.zoneId ?? null]
  );
  return result.rows.map(mapDevice);
}
