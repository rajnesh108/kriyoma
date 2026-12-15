export interface Site {
  id: string;
  name: string;
  createdAt: string;
}

export interface Zone {
  id: string;
  siteId: string;
  name: string;
  createdAt: string;
}

export interface Device {
  id: string;
  zoneId: string;
  siteId: string;
  name: string;
  kind: "camera" | "sensor" | "microphone";
  createdAt: string;
}

export interface EventItem {
  id: string;
  eventType: string;
  payload: Record<string, unknown>;
  occurredAt: string;
  createdAt: string;
  device: { id: string; name: string; kind: string };
  zone: { id: string; name: string };
  site: { id: string; name: string };
}

export interface Incident {
  id: string;
  status: "open" | "closed";
  openedAt: string;
  closedAt: string | null;
  eventCount: number;
  zone: { id: string; name: string };
  site: { id: string; name: string };
  events: EventItem[];
}

export interface Health {
  status: string;
  database: string;
  redis: string;
}

export interface Environment {
  apiUrl: string;
  health: Health | null;
  error: string | null;
  sites: Site[];
  zones: Zone[];
  devices: Device[];
  events: EventItem[];
  incidents: Incident[];
}
