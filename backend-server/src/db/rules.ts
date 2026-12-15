import { randomUUID } from "crypto";
import { pool } from "./pool";
import type { Rule, RuleOperator, RuleThreshold } from "../types";

interface RuleRow {
  id: string;
  name: string;
  event_type: string;
  field: string;
  operator: RuleOperator;
  threshold: RuleThreshold;
  enabled: boolean;
  created_at: Date | string;
}

function mapRule(row: RuleRow): Rule {
  return {
    id: row.id,
    name: row.name,
    eventType: row.event_type,
    field: row.field,
    operator: row.operator,
    threshold: row.threshold,
    enabled: row.enabled,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

const ruleSelect = `
  SELECT id, name, event_type, field, operator, threshold, enabled, created_at
  FROM rules
`;

export async function listRules(): Promise<Rule[]> {
  const result = await pool.query<RuleRow>(`${ruleSelect} ORDER BY created_at ASC, name ASC`);
  return result.rows.map(mapRule);
}

export async function listEnabledRules(): Promise<Rule[]> {
  const result = await pool.query<RuleRow>(
    `${ruleSelect} WHERE enabled = true ORDER BY created_at ASC, name ASC`
  );
  return result.rows.map(mapRule);
}

export async function insertRule(input: {
  name: string;
  eventType: string;
  field: string;
  operator: RuleOperator;
  threshold: RuleThreshold;
}): Promise<Rule> {
  const id = randomUUID();
  const result = await pool.query<RuleRow>(
    `INSERT INTO rules (id, name, event_type, field, operator, threshold)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)
     RETURNING id, name, event_type, field, operator, threshold, enabled, created_at`,
    [id, input.name, input.eventType, input.field, input.operator, JSON.stringify(input.threshold)]
  );
  return mapRule(result.rows[0]);
}
