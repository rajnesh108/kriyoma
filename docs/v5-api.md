# KRIYOMA V5 — Vision curls

Intelligence service: `http://localhost:8100`

Core API: `http://localhost:4100`

Start the API first, and restart it after pulling V5 so the `Person detected` rule is installed. The vision route posts people to Core. In Postman, use **Import → Raw text** for the health and event curls. The frame call is a form upload: `deviceId`, file field `frame`, and optional `recordedAt`.

Entrance Camera, from the V1 seed:

| Record | Id |
| --- | --- |
| Entrance Camera | `eed1796b-2510-4b07-86f2-2a7daf348c49` |

Save a JPEG of a standing person as `person.jpg` in the folder where you run curl.

## Health

```bash
curl --location "http://localhost:8100/health"
```

## Standing person

The response lists one person detection, and Core stores a `camera.detection` event.

```bash
curl --location "http://localhost:8100/vision/frames" \
--form "deviceId=eed1796b-2510-4b07-86f2-2a7daf348c49" \
--form "frame=@person.jpg" \
--form "recordedAt=2026-12-15T09:00:00.000Z"
```

## Blank frame

A white or empty JPEG returns `"detections": []` and `"events": []`.

```bash
curl --location "http://localhost:8100/vision/frames" \
--form "deviceId=eed1796b-2510-4b07-86f2-2a7daf348c49" \
--form "frame=@blank.jpg"
```

## Read it back from Core

```bash
curl --location "http://localhost:4100/api/events?deviceId=eed1796b-2510-4b07-86f2-2a7daf348c49&limit=5"
```

```bash
curl --location "http://localhost:4100/api/rules"
```
