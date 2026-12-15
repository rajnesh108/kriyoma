# KRIYOMA V2 — API curls

Base URL: `http://localhost:4100`

The API process must be running so it can consume the Redis stream. Import any block into Postman with **Import → Raw text**.

These ids are the seeded Entrance Climate sensor and Entrance zone. Copy fresh ids from `GET /api/devices` if yours differ.

| Record | Id |
| --- | --- |
| Zone Entrance | `ec5b15ff-0241-4255-901d-97d9c7973a70` |
| Entrance Climate | `c85b5f53-efec-4855-ab38-1e06aefeffab` |

## Rules

```bash
curl --location "http://localhost:4100/api/rules"
```

```bash
curl --location "http://localhost:4100/api/rules" \
--header "Content-Type: application/json" \
--data "{\"name\":\"Very high temperature\",\"eventType\":\"sensor.reading\",\"field\":\"temperatureC\",\"operator\":\"gte\",\"threshold\":40}"
```

`operator` is `gt`, `gte`, `lt`, `lte`, or `eq`. Comparisons other than `eq` need a numeric `threshold`.

## Events that open an incident

Post these two a few seconds apart. Both match the default rules and share Entrance, so they become one incident.

```bash
curl --location "http://localhost:4100/api/events" \
--header "Content-Type: application/json" \
--data "{\"deviceId\":\"c85b5f53-efec-4855-ab38-1e06aefeffab\",\"eventType\":\"sensor.reading\",\"payload\":{\"temperatureC\":31.4,\"humidityPct\":62}}"
```

```bash
curl --location "http://localhost:4100/api/events" \
--header "Content-Type: application/json" \
--data "{\"deviceId\":\"c85b5f53-efec-4855-ab38-1e06aefeffab\",\"eventType\":\"sensor.motion\",\"payload\":{\"motion\":true}}"
```

A reading of 20 is stored and does not join that incident:

```bash
curl --location "http://localhost:4100/api/events" \
--header "Content-Type: application/json" \
--data "{\"deviceId\":\"c85b5f53-efec-4855-ab38-1e06aefeffab\",\"eventType\":\"sensor.reading\",\"payload\":{\"temperatureC\":20}}"
```

## Incidents

The list gives `eventCount`. The single-incident call includes the events.

```bash
curl --location "http://localhost:4100/api/incidents?zoneId=ec5b15ff-0241-4255-901d-97d9c7973a70"
```

```bash
curl --location "http://localhost:4100/api/incidents/INCIDENT_ID"
```

Replace `INCIDENT_ID` with `id` from the list. An unknown id returns 404.
