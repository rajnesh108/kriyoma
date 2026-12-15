import { Router } from "express";
import { getDevice } from "../db/devices";
import { insertEvent, listEvents } from "../db/events";
import { HttpError, asyncHandler, queryString } from "../lib/http";
import { publishEvent } from "../services/stream";
import { eventInput, eventQuery } from "../validation";

export const eventsRouter = Router();

eventsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = eventQuery.parse({
      siteId: queryString(req.query.siteId),
      zoneId: queryString(req.query.zoneId),
      deviceId: queryString(req.query.deviceId),
      limit: queryString(req.query.limit),
    });
    res.json(await listEvents(query));
  })
);

eventsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = eventInput.parse(req.body);
    const device = await getDevice(input.deviceId);
    if (!device) throw new HttpError(404, "Device was not found");
    const event = await insertEvent({
      deviceId: input.deviceId,
      eventType: input.eventType,
      payload: input.payload,
      occurredAt: input.occurredAt ?? new Date().toISOString(),
    });
    try {
      await publishEvent(event.id);
    } catch {
      throw new HttpError(503, "Event was stored but Redis is unavailable. Start Redis with docker compose up -d.");
    }
    res.status(201).json(event);
  })
);
