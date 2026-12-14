import { Router } from "express";
import { insertSite, listSites } from "../db/sites";
import { asyncHandler } from "../lib/http";
import { siteInput } from "../validation";

export const sitesRouter = Router();

sitesRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    res.json(await listSites());
  })
);

sitesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = siteInput.parse(req.body);
    const site = await insertSite(input.name);
    res.status(201).json(site);
  })
);
