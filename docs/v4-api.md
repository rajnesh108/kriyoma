# KRIYOMA V4 — Sensor curls

Sensor service: `http://localhost:8100`

Core API: `http://localhost:4100`

Start the API first. The sensor service posts anomalies to it. In Postman, use **Import → Raw text**.

Entrance Climate, from the V1 seed:

| Record | Id |
| --- | --- |
| Entrance Climate | `c85b5f53-efec-4855-ab38-1e06aefeffab` |

## Health

```bash
curl --location "http://localhost:8100/health"
```

## Temperature spike

Twelve steady readings and one hot reading. The response lists one temperature anomaly, and Core stores a `sensor.anomaly` event.

```bash
curl --location "http://localhost:8100/sensor/readings" \
--header "Content-Type: application/json" \
--data "{\"deviceId\":\"c85b5f53-efec-4855-ab38-1e06aefeffab\",\"readings\":[{\"temperatureC\":22,\"humidityPct\":45,\"motion\":false},{\"temperatureC\":22.1,\"humidityPct\":45,\"motion\":false},{\"temperatureC\":21.9,\"humidityPct\":46,\"motion\":false},{\"temperatureC\":22,\"humidityPct\":45,\"motion\":false},{\"temperatureC\":22.2,\"humidityPct\":44,\"motion\":false},{\"temperatureC\":21.8,\"humidityPct\":45,\"motion\":false},{\"temperatureC\":22,\"humidityPct\":45,\"motion\":false},{\"temperatureC\":22.1,\"humidityPct\":45,\"motion\":false},{\"temperatureC\":22,\"humidityPct\":45,\"motion\":false},{\"temperatureC\":21.9,\"humidityPct\":45,\"motion\":false},{\"temperatureC\":22,\"humidityPct\":45,\"motion\":false},{\"temperatureC\":22.2,\"humidityPct\":45,\"motion\":false},{\"temperatureC\":45,\"humidityPct\":45,\"motion\":false,\"recordedAt\":\"2026-12-15T08:00:00.000Z\"}]}"
```

## Quiet batch

```bash
curl --location "http://localhost:8100/sensor/readings" \
--header "Content-Type: application/json" \
--data "{\"deviceId\":\"c85b5f53-efec-4855-ab38-1e06aefeffab\",\"readings\":[{\"temperatureC\":22,\"humidityPct\":45,\"motion\":false},{\"temperatureC\":22,\"humidityPct\":45,\"motion\":false},{\"temperatureC\":22,\"humidityPct\":45,\"motion\":false}]}"
```

The body is `"anomalies": []` and `"events": []`.

## Read it back from Core

```bash
curl --location "http://localhost:4100/api/events?deviceId=c85b5f53-efec-4855-ab38-1e06aefeffab&limit=5"
```
