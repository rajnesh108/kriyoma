import type { Device, Environment, EventItem, Health, Incident, Site, Zone } from "./types";

export const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4100";

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`${path} returned ${response.status}`);
  }
  return (await response.json()) as T;
}

export async function loadEnvironment(): Promise<Environment> {
  try {
    const health = await getJson<Health>("/api/health");
    const sites = await getJson<Site[]>("/api/sites");
    const zoneGroups = await Promise.all(
      sites.map((site) => getJson<Zone[]>(`/api/sites/${site.id}/zones`))
    );
    const devices = await getJson<Device[]>("/api/devices");
    const events = await getJson<EventItem[]>("/api/events?limit=50");
    const listed = await getJson<Incident[]>("/api/incidents");
    const incidents = await Promise.all(
      listed.slice(0, 20).map((incident) => getJson<Incident>(`/api/incidents/${incident.id}`))
    );
    return {
      apiUrl,
      health,
      error: null,
      sites,
      zones: zoneGroups.flat(),
      devices,
      events,
      incidents,
    };
  } catch (error) {
    return {
      apiUrl,
      health: null,
      error: error instanceof Error ? error.message : "The API is unavailable.",
      sites: [],
      zones: [],
      devices: [],
      events: [],
      incidents: [],
    };
  }
}
