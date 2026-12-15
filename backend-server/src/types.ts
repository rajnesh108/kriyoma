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

export const ruleOperators = ["gt", "gte", "lt", "lte", "eq"] as const;

export type RuleOperator = (typeof ruleOperators)[number];

export type RuleThreshold = number | boolean | string;

export interface Rule {
  id: string;
  name: string;
  eventType: string;
  field: string;
  operator: RuleOperator;
  threshold: RuleThreshold;
  enabled: boolean;
  createdAt: string;
}

export interface Incident {
  id: string;
  status: "open" | "closed";
  openedAt: string;
  closedAt: string | null;
  eventCount: number;
  zone: {
    id: string;
    name: string;
  };
  site: {
    id: string;
    name: string;
  };
  events: EventItem[];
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
