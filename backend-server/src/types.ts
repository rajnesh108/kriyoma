export const deviceKinds = ["camera", "sensor", "microphone"] as const;

export type DeviceKind = (typeof deviceKinds)[number];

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
  kind: DeviceKind;
  createdAt: string;
}

export interface EventItem {
  id: string;
  eventType: string;
  payload: Record<string, unknown>;
  occurredAt: string;
  createdAt: string;
  device: {
    id: string;
    name: string;
    kind: DeviceKind;
  };
  zone: {
    id: string;
    name: string;
  };
  site: {
    id: string;
    name: string;
  };
}
