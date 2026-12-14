import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { deviceInput, eventInput, eventQuery, siteInput } from "../src/validation";

describe("site input", () => {
  it("trims a site name", () => {
    assert.deepEqual(siteInput.parse({ name: "  North Gate  " }), { name: "North Gate" });
  });

  it("rejects an empty name", () => {
    assert.throws(() => siteInput.parse({ name: "   " }), /Name is required/);
  });
});

describe("device input", () => {
  it("accepts a camera", () => {
    assert.deepEqual(deviceInput.parse({ name: "Entrance Camera", kind: "camera" }), {
      name: "Entrance Camera",
      kind: "camera",
    });
  });

  it("rejects an unknown kind", () => {
    assert.throws(() => deviceInput.parse({ name: "Badge reader", kind: "badge" }), /camera, sensor, or microphone/);
  });
});

describe("event input", () => {
  it("defaults a missing payload to an empty object", () => {
    const parsed = eventInput.parse({
      deviceId: "11111111-1111-4111-8111-111111111111",
      eventType: "camera.detection",
    });
    assert.deepEqual(parsed.payload, {});
    assert.equal(parsed.occurredAt, undefined);
  });

  it("rejects an event type with spaces", () => {
    assert.throws(
      () =>
        eventInput.parse({
          deviceId: "11111111-1111-4111-8111-111111111111",
          eventType: "Camera Detection",
        }),
      /lowercase letters/
    );
  });

  it("rejects a device id that is not a UUID", () => {
    assert.throws(
      () => eventInput.parse({ deviceId: "entrance-camera", eventType: "sensor.motion" }),
      /UUID/
    );
  });
});

describe("event query", () => {
  it("defaults the limit and treats blank filters as unset", () => {
    assert.deepEqual(eventQuery.parse({ siteId: "", zoneId: "  ", deviceId: undefined, limit: "" }), {
      siteId: undefined,
      zoneId: undefined,
      deviceId: undefined,
      limit: 50,
    });
  });

  it("rejects a limit above 200", () => {
    assert.throws(() => eventQuery.parse({ limit: "201" }), /200/);
  });
});
