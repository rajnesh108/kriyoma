import { Router } from "express";
import { getSite } from "../db/sites";
import { insertZone, listZones } from "../db/zones";
import { HttpError, asyncHandler } from "../lib/http";
import { uuidParam, zoneInput } from "../validation";

export const zonesRouter = Router({ mergeParams: true });

zonesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const siteId = uuidParam.parse(req.params.siteId);
    const site = await getSite(siteId);
    if (!site) throw new HttpError(404, "Site was not found");
    res.json(await listZones(siteId));
  })
);

zonesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const siteId = uuidParam.parse(req.params.siteId);
    const site = await getSite(siteId);
    if (!site) throw new HttpError(404, "Site was not found");
    const input = zoneInput.parse(req.body);
    const zone = await insertZone(siteId, input.name);
    res.status(201).json(zone);
  })
);
