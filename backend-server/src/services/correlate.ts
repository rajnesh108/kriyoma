import { config } from "../config";
import { attachEvent, createIncident, findOpenIncident, incidentIdForEvent } from "../db/incidents";
import { getEvent } from "../db/events";
import { listEnabledRules } from "../db/rules";
import { eventMatchesRule } from "./rules";

export async function correlateEvent(eventId: string): Promise<string | null> {
  const existing = await incidentIdForEvent(eventId);
  if (existing) return existing;

  const event = await getEvent(eventId);
  if (!event) return null;

  const rules = await listEnabledRules();
  const matched = rules.some((rule) => eventMatchesRule(event, rule));
  if (!matched) return null;

  const windowMs = config.correlationWindowSeconds * 1000;
  const occurredMs = new Date(event.occurredAt).getTime();
  const from = new Date(occurredMs - windowMs).toISOString();
  const to = new Date(occurredMs + windowMs).toISOString();
  const openId = await findOpenIncident(event.zone.id, from, to);
  if (openId) {
    await attachEvent(openId, event.id);
    return openId;
  }
  return createIncident(event.zone.id, event.occurredAt, event.id);
}
