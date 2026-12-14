# KRIYOMA V1 — API curls

Base URL: `http://localhost:4100`

Start the stack, then import any block into Postman with **Import → Raw text**.

```powershell
docker compose up -d
npm run dev:api
npm run seed
```

`npm run seed` creates North Gate if it is missing. These ids are the current seed:

| Record | Id |
| --- | --- |
| Site North Gate | `589c2ea8-0e1f-42cb-9189-1b3cb1e8fa40` |
| Zone Entrance | `ec5b15ff-0241-4255-901d-97d9c7973a70` |
| Entrance Camera | `eed1796b-2510-4b07-86f2-2a7daf348c49` |
| Entrance Climate | `c85b5f53-efec-4855-ab38-1e06aefeffab` |
| Entrance Microphone | `b98088ae-5061-49bc-8437-d765f57920cd` |

A new database gets new ids. Copy `id` from each POST response before calling the next URL.

## Health

```bash
curl --location "http://localhost:4100/api/health"
```

Ready when the body is `{"status":"ok","database":"ok","redis":"ok"}`.

## Sites

```bash
curl --location "http://localhost:4100/api/sites"
```

```bash
curl --location "http://localhost:4100/api/sites" \
--header "Content-Type: application/json" \
--data "{\"name\":\"Warehouse\"}"
```

## Zones

```bash
curl --location "http://localhost:4100/api/sites/589c2ea8-0e1f-42cb-9189-1b3cb1e8fa40/zones"
```

```bash
curl --location "http://localhost:4100/api/sites/589c2ea8-0e1f-42cb-9189-1b3cb1e8fa40/zones" \
--header "Content-Type: application/json" \
--data "{\"name\":\"Loading Dock\"}"
```

A second zone named `Entrance` on North Gate returns 409. Zone names are unique per site.

## Devices

`kind` is `camera`, `sensor`, or `microphone`.

```bash
curl --location "http://localhost:4100/api/devices"
```

```bash
curl --location "http://localhost:4100/api/devices?siteId=589c2ea8-0e1f-42cb-9189-1b3cb1e8fa40"
```

```bash
curl --location "http://localhost:4100/api/devices?zoneId=ec5b15ff-0241-4255-901d-97d9c7973a70"
```

```bash
curl --location "http://localhost:4100/api/zones/ec5b15ff-0241-4255-901d-97d9c7973a70/devices"
```

```bash
curl --location "http://localhost:4100/api/zones/ec5b15ff-0241-4255-901d-97d9c7973a70/devices" \
--header "Content-Type: application/json" \
--data "{\"name\":\"Dock Camera\",\"kind\":\"camera\"}"
```

## Events

`eventType` is lowercase, with dots, underscores, or hyphens. Examples: `camera.detection`, `sensor.reading`, `sensor.motion`, `acoustic.detection`.

`occurredAt` and `payload` can be omitted. `occurredAt` defaults to the current time. `payload` defaults to `{}`. `limit` is 1 to 200 and defaults to 50.

List events:

```bash
curl --location "http://localhost:4100/api/events?limit=4"
```

```bash
curl --location "http://localhost:4100/api/events?siteId=589c2ea8-0e1f-42cb-9189-1b3cb1e8fa40"
```

```bash
curl --location "http://localhost:4100/api/events?zoneId=ec5b15ff-0241-4255-901d-97d9c7973a70&limit=4"
```

```bash
curl --location "http://localhost:4100/api/events?deviceId=eed1796b-2510-4b07-86f2-2a7daf348c49"
```

Camera detection on Entrance Camera:

```bash
curl --location "http://localhost:4100/api/events" \
--header "Content-Type: application/json" \
--data "{\"deviceId\":\"eed1796b-2510-4b07-86f2-2a7daf348c49\",\"eventType\":\"camera.detection\",\"payload\":{\"label\":\"person\",\"confidence\":0.93,\"activity\":\"standing\"}}"
```

Sensor reading on Entrance Climate:

```bash
curl --location "http://localhost:4100/api/events" \
--header "Content-Type: application/json" \
--data "{\"deviceId\":\"c85b5f53-efec-4855-ab38-1e06aefeffab\",\"eventType\":\"sensor.reading\",\"payload\":{\"temperatureC\":31.4,\"humidityPct\":62}}"
```

Motion on Entrance Climate:

```bash
curl --location "http://localhost:4100/api/events" \
--header "Content-Type: application/json" \
--data "{\"deviceId\":\"c85b5f53-efec-4855-ab38-1e06aefeffab\",\"eventType\":\"sensor.motion\",\"payload\":{\"motion\":true}}"
```

Sound on Entrance Microphone:

```bash
curl --location "http://localhost:4100/api/events" \
--header "Content-Type: application/json" \
--data "{\"deviceId\":\"b98088ae-5061-49bc-8437-d765f57920cd\",\"eventType\":\"acoustic.detection\",\"payload\":{\"label\":\"impact\",\"levelDb\":78}}"
```

An unknown `deviceId` returns 404. A device id that is not a UUID returns 400.
