import { z } from "zod";
import { deviceKinds } from "./types";

const nameSchema = z
  .string({ required_error: "Name is required" })
  .trim()
  .min(1, "Name is required")
  .max(120, "Name must be 120 characters or fewer");

export const siteInput = z.object({
  name: nameSchema,
});

export const zoneInput = z.object({
  name: nameSchema,
});

export const deviceInput = z.object({
  name: nameSchema,
  kind: z.enum(deviceKinds, {
    errorMap: () => ({ message: "Kind must be camera, sensor, or microphone" }),
  }),
});

export const eventInput = z.object({
  deviceId: z.string({ required_error: "Device id is required" }).uuid("Device id must be a UUID"),
  eventType: z
    .string({ required_error: "Event type is required" })
    .trim()
    .min(1, "Event type is required")
    .max(80, "Event type must be 80 characters or fewer")
    .regex(
      /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/,
      "Event type must use lowercase letters, numbers, dots, underscores, or hyphens"
    ),
  payload: z.record(z.unknown()).optional().default({}),
  occurredAt: z
    .string()
    .datetime({ offset: true, message: "Occurred at must be an ISO timestamp" })
    .optional(),
});

export const uuidParam = z.string().uuid("Id must be a UUID");

function blankToUndefined(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

export const eventQuery = z.object({
  siteId: z.preprocess(blankToUndefined, z.string().uuid("Site id must be a UUID").optional()),
  zoneId: z.preprocess(blankToUndefined, z.string().uuid("Zone id must be a UUID").optional()),
  deviceId: z.preprocess(blankToUndefined, z.string().uuid("Device id must be a UUID").optional()),
  limit: z.preprocess(
    blankToUndefined,
    z.coerce.number().int().min(1).max(200).optional().default(50)
  ),
});

export type SiteInput = z.infer<typeof siteInput>;
export type ZoneInput = z.infer<typeof zoneInput>;
export type DeviceInput = z.infer<typeof deviceInput>;
export type EventInput = z.infer<typeof eventInput>;
export type EventQuery = z.infer<typeof eventQuery>;
