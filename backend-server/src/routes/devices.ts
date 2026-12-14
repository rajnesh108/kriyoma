import { Router } from "express";
import { getZone } from "../db/zones";
import { insertDevice, listDevices } from "../db/devices";
import { HttpError, asyncHandler, queryString } from "../lib/http";
import { deviceInput, eventQuery, uuidParam } from "../validation";

export const zoneDevicesRouter = Router({ mergeParams: true });

zoneDevicesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const zoneId = uuidParam.parse(req.params.zoneId);
    const zone = await getZone(zoneId);
    if (!zone) throw new HttpError(404, "Zone was not found");
    res.json(await listDevices({ zoneId }));
  })
);

zoneDevicesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const zoneId = uuidParam.parse(req.params.zoneId);
    const zone = await getZone(zoneId);
    if (!zone) throw new HttpError(404, "Zone was not found");
    const input = deviceInput.parse(req.body);
    const device = await insertDevice(zoneId, input.name, input.kind);
    res.status(201).json(device);
  })
);

export const devicesRouter = Router();

devicesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = eventQuery.pick({ siteId: true, zoneId: true }).parse({
      siteId: queryString(req.query.siteId),
      zoneId: queryString(req.query.zoneId),
    });
    res.json(await listDevices(query));
  })
);
