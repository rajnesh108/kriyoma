# KRIYOMA configuration

Local connection values match `.env.example` and `docker-compose.yml`. Copy `.env.example` to `.env` before starting the API.

## PostgreSQL from Windows

Use this from the API and from any other program running on this PC.

| Field | Value |
| --- | --- |
| Host | `localhost` |
| Port | `5433` |
| Database | `kriyoma` |
| Username | `kriyoma` |
| Password | `kriyoma` |

```text
DATABASE_URL=postgresql://kriyoma:kriyoma@localhost:5433/kriyoma
```

Port 5433 is the published host port. Port 5432 on this machine stays free for another Postgres instance.

## PostgreSQL from pgAdmin

Open pgAdmin at http://localhost:8080. The name `kriyoma-postgres` exists only on the KRIYOMA Docker network. pgAdmin is a separate container, so its lookup fails with `Name does not resolve`. Postgres itself is healthy.

In the pgAdmin server form, use the published port on your machine:

| Field | Value |
| --- | --- |
| Host name/address | `host.docker.internal` |
| Port | `5433` |
| Maintenance database | `kriyoma` |
| Username | `kriyoma` |
| Password | `kriyoma` |

`host.docker.internal` is the Windows machine as seen from inside pgAdmin. Port 5433 is the same published port the API uses.

Use `kriyoma-postgres` and port `5432` only after pgAdmin is attached to the `kriyoma_default` network. A program on Windows uses `localhost` and port `5433`.

## Redis

V1 only checks that Redis answers. Event streams start in V2.

| From | Address |
| --- | --- |
| Windows and the API | `localhost:6379` |
| Another container on `kriyoma_default` | `kriyoma-redis:6379` |

```text
REDIS_URL=redis://localhost:6379
```

V2 publishes each new event id to the Redis stream `kriyoma:events`. The API consumes the group `kriyoma-correlator`. Matching events in the same zone join one open incident when they fall within `CORRELATION_WINDOW_SECONDS`. The default is 30. The same number of seconds after an id is processed, that id is deleted from Redis. PostgreSQL keeps the event and the incident.

```text
CORRELATION_WINDOW_SECONDS=30
```

## Intelligence service

The sensor and vision routes listen on port **8100**. Sensor batches post anomalies to the Core API. Camera frames post person detections to the Core API.

| Field | Value |
| --- | --- |
| Base URL | `http://localhost:8100` |
| Health | `GET /health` |
| Readings | `POST /sensor/readings` |
| Frames | `POST /vision/frames` |
| Core API | `http://127.0.0.1:4100` |

```text
CORE_API_URL=http://127.0.0.1:4100
```

## API

| Field | Value |
| --- | --- |
| Base URL | `http://localhost:4100` |
| Health | `GET /api/health` |

```text
PORT=4100
```

Health is ready when the body is `{"status":"ok","database":"ok","redis":"ok"}`.
