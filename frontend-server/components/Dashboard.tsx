"use client";

import { useEffect, useState } from "react";
import { loadEnvironment } from "../lib/api";
import type { Device, Environment, EventItem } from "../lib/types";

const reportWindowMs = 2 * 60 * 1000;

export function Dashboard({ initial }: { initial: Environment }) {
  const [environment, setEnvironment] = useState(initial);
  const [siteId, setSiteId] = useState(initial.sites[0]?.id ?? "");
  const [incidentId, setIncidentId] = useState(initial.incidents[0]?.id ?? "");

  useEffect(() => {
    const timer = setInterval(() => {
      void loadEnvironment().then(setEnvironment);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  const sites = environment.sites;
  const selectedSite = sites.find((site) => site.id === siteId) ?? sites[0];
  const activeSiteId = selectedSite?.id ?? "";
  const zones = environment.zones.filter((zone) => zone.siteId === activeSiteId);
  const devices = environment.devices.filter((device) => device.siteId === activeSiteId);
  const events = environment.events.filter((event) => event.site.id === activeSiteId);
  const incidents = environment.incidents.filter((incident) => incident.site.id === activeSiteId);
  const selectedIncident = incidents.find((incident) => incident.id === incidentId) ?? incidents[0];

  return (
    <div className="shell">
      <header className="topbar">
        <div>
          <p className="eyebrow"><a href="/">KRIYOMA</a></p>
          <h1>Admin</h1>
          <p>Devices, events, and incidents. The page refreshes every 3 seconds.</p>
        </div>
        <div className="health">
          <HealthLine environment={environment} />
          <form action="/admin/logout" method="post">
            <button className="logout" type="submit">Log out</button>
          </form>
        </div>
      </header>

      {environment.error ? <p className="error">{environment.error} Start the API with npm run dev:api.</p> : null}

      <main className="layout">
        <section className="panel">
          <h2>Sites and devices</h2>
          <div className="sites">
            {sites.map((site) => (
              <button
                key={site.id}
                type="button"
                aria-pressed={site.id === activeSiteId}
                onClick={() => setSiteId(site.id)}
              >
                {site.name}
              </button>
            ))}
          </div>
          {sites.length === 0 ? <p>No sites yet. Run npm run seed.</p> : null}
          {zones.map((zone) => (
            <div className="zone" key={zone.id}>
              <h3>{zone.name}</h3>
              {devices
                .filter((device) => device.zoneId === zone.id)
                .map((device) => (
                  <DeviceRow key={device.id} device={device} events={events} />
                ))}
            </div>
          ))}
        </section>

        <section className="panel">
          <h2>Events</h2>
          {events.length === 0 ? <p>No events for this site.</p> : null}
          {events.map((event) => (
            <article className="event" key={event.id}>
              <span className="kind">{event.eventType}</span>
              <strong>
                {event.device.name} · {event.zone.name}
              </strong>
              <span>{payloadText(event.payload)}</span>
              <span className="time">{formatTime(event.occurredAt)}</span>
            </article>
          ))}
        </section>

        <section className="panel">
          <h2>Incidents</h2>
          {incidents.length === 0 ? <p>No incidents for this site.</p> : null}
          <div className="incident-list">
            {incidents.map((incident) => (
              <button
                className="incident"
                key={incident.id}
                type="button"
                aria-pressed={incident.id === selectedIncident?.id}
                onClick={() => setIncidentId(incident.id)}
              >
                <strong>
                  {incident.zone.name} · {incident.status}
                </strong>
                <span>
                  {incident.eventCount} {incident.eventCount === 1 ? "event" : "events"}
                </span>
                <span className="time">{formatTime(incident.openedAt)}</span>
              </button>
            ))}
          </div>
          {selectedIncident ? (
            <div className="evidence">
              <h3>Evidence</h3>
              {selectedIncident.events.map((event) => (
                <article className="event" key={event.id}>
                  <span className="kind">{event.eventType}</span>
                  <span>{payloadText(event.payload)}</span>
                  <span className="time">{formatTime(event.occurredAt)}</span>
                </article>
              ))}
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}

function HealthLine({ environment }: { environment: Environment }) {
  const health = environment.health;
  if (!health) return <p className="warn">API unavailable</p>;
  const ready = health.status === "ok";
  return (
    <>
      <p className={ready ? "ok" : "warn"}>
        <strong>{ready ? "API ready" : "API degraded"}</strong>
      </p>
      <p>
        Database {health.database} · Redis {health.redis}
      </p>
    </>
  );
}

function DeviceRow({ device, events }: { device: Device; events: EventItem[] }) {
  const latest = events.find((event) => event.device.id === device.id);
  const status = deviceStatus(latest);
  return (
    <article className="device">
      <strong>{device.name}</strong>
      <span className="kind">{device.kind}</span>
      <span className={status.tone}>{status.label}</span>
      {latest ? <span className="meta">{payloadText(latest.payload)}</span> : null}
    </article>
  );
}

function deviceStatus(latest: EventItem | undefined): { label: string; tone: "live" | "quiet" | "idle" } {
  if (!latest) return { label: "No recent report", tone: "idle" };
  const age = Date.now() - new Date(latest.occurredAt).getTime();
  if (age >= 0 && age < reportWindowMs) return { label: "Reporting", tone: "live" };
  return { label: `Last report ${formatTime(latest.occurredAt)}`, tone: "quiet" };
}

function payloadText(payload: Record<string, unknown>): string {
  const text = Object.entries(payload)
    .map(([key, value]) => `${key} ${String(value)}`)
    .join(" · ");
  return text || "No payload";
}

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}
