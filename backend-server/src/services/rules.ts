import type { RuleOperator, RuleThreshold } from "../types";

export function eventMatchesRule(
  event: { eventType: string; payload: Record<string, unknown> },
  rule: { enabled: boolean; eventType: string; field: string; operator: RuleOperator; threshold: RuleThreshold }
): boolean {
  if (!rule.enabled || event.eventType !== rule.eventType) return false;
  if (!Object.prototype.hasOwnProperty.call(event.payload, rule.field)) return false;
  return compare(event.payload[rule.field], rule.operator, rule.threshold);
}

function compare(value: unknown, operator: RuleOperator, threshold: RuleThreshold): boolean {
  if (operator === "eq") return value === threshold;
  if (typeof value !== "number" || typeof threshold !== "number") return false;
  if (operator === "gt") return value > threshold;
  if (operator === "gte") return value >= threshold;
  if (operator === "lt") return value < threshold;
  return value <= threshold;
}
