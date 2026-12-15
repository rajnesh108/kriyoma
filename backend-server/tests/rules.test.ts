import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { eventMatchesRule } from "../src/services/rules";
import { ruleInput } from "../src/validation";

const highTemperature = {
  enabled: true,
  eventType: "sensor.reading",
  field: "temperatureC",
  operator: "gt" as const,
  threshold: 30,
};

describe("event rules", () => {
  it("matches a temperature above the threshold", () => {
    assert.equal(
      eventMatchesRule({ eventType: "sensor.reading", payload: { temperatureC: 31.4 } }, highTemperature),
      true
    );
  });

  it("ignores a temperature at the threshold", () => {
    assert.equal(
      eventMatchesRule({ eventType: "sensor.reading", payload: { temperatureC: 30 } }, highTemperature),
      false
    );
  });

  it("matches motion only when the payload says true", () => {
    const rule = {
      enabled: true,
      eventType: "sensor.motion",
      field: "motion",
      operator: "eq" as const,
      threshold: true,
    };
    assert.equal(eventMatchesRule({ eventType: "sensor.motion", payload: { motion: true } }, rule), true);
    assert.equal(eventMatchesRule({ eventType: "sensor.motion", payload: { motion: false } }, rule), false);
  });

  it("rejects a greater-than rule whose threshold is not a number", () => {
    assert.throws(() => ruleInput.parse({
      name: "Hot",
      eventType: "sensor.reading",
      field: "temperatureC",
      operator: "gt",
      threshold: true,
    }), /number/);
  });
});
