CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS sites (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS zones (
  id UUID PRIMARY KEY,
  site_id UUID NOT NULL REFERENCES sites (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (site_id, name)
);

CREATE TABLE IF NOT EXISTS devices (
  id UUID PRIMARY KEY,
  zone_id UUID NOT NULL REFERENCES zones (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('camera', 'sensor', 'microphone')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY,
  device_id UUID NOT NULL REFERENCES devices (id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS zones_site_id_idx ON zones (site_id);
CREATE INDEX IF NOT EXISTS devices_zone_id_idx ON devices (zone_id);
CREATE INDEX IF NOT EXISTS events_device_id_idx ON events (device_id);
CREATE INDEX IF NOT EXISTS events_occurred_at_idx ON events (occurred_at DESC);

CREATE TABLE IF NOT EXISTS rules (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  event_type TEXT NOT NULL,
  field TEXT NOT NULL,
  operator TEXT NOT NULL CHECK (operator IN ('gt', 'gte', 'lt', 'lte', 'eq')),
  threshold JSONB NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO rules (id, name, event_type, field, operator, threshold)
VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'High temperature', 'sensor.reading', 'temperatureC', 'gt', '30'::jsonb),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'Motion detected', 'sensor.motion', 'motion', 'eq', 'true'::jsonb),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'Sensor anomaly', 'sensor.anomaly', 'anomaly', 'eq', 'true'::jsonb),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4', 'Person detected', 'camera.detection', 'label', 'eq', '"person"'::jsonb)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS incidents (
  id UUID PRIMARY KEY,
  zone_id UUID NOT NULL REFERENCES zones (id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('open', 'closed')),
  opened_at TIMESTAMPTZ NOT NULL,
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS incident_events (
  incident_id UUID NOT NULL REFERENCES incidents (id) ON DELETE CASCADE,
  event_id UUID NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  PRIMARY KEY (incident_id, event_id)
);

CREATE INDEX IF NOT EXISTS incidents_zone_id_idx ON incidents (zone_id);
CREATE INDEX IF NOT EXISTS incident_events_event_id_idx ON incident_events (event_id);
