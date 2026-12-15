import { Router } from "express";
import { getIncident, listIncidents } from "../db/incidents";
import { HttpError, asyncHandler, queryString } from "../lib/http";
import { incidentQuery, uuidParam } from "../validation";

export const incidentsRouter = Router();

incidentsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = incidentQuery.parse({
      siteId: queryString(req.query.siteId),
      zoneId: queryString(req.query.zoneId),
      status: queryString(req.query.status),
    });
    res.json(await listIncidents(query));
  })
);

incidentsRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = uuidParam.parse(req.params.id);
    const incident = await getIncident(id);
    if (!incident) throw new HttpError(404, "Incident was not found");
    res.json(incident);
  })
);
