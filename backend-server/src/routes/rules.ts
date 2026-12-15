import { Router } from "express";
import { insertRule, listRules } from "../db/rules";
import { asyncHandler } from "../lib/http";
import { ruleInput } from "../validation";

export const rulesRouter = Router();

rulesRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    res.json(await listRules());
  })
);

rulesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = ruleInput.parse(req.body);
    const rule = await insertRule(input);
    res.status(201).json(rule);
  })
);
