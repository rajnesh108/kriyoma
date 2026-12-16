# GitHub Flow

KRIYOMA is built one version at a time. Each version is tested on Windows, merged, and tagged before the next one starts.

| Version | What you build | What you demonstrate |
| --- | --- | --- |
| **V1** | Core event store | Sites, zones, devices, and events in PostgreSQL |
| **V2** | Event bus and rules | Redis Streams and zone incidents |
| **V3** | Dashboard | Next.js view of devices, events, and incidents |
| **V4** | Sensor | Temperature, humidity, and motion anomalies |
| **V5** | Vision | Object and activity detection |
| **V5.1** | YOLO vision | Optional YOLOv8n person scan. HOG stays the default. |
| **V5.2** | Sensor and streaming | Sensor protocols, and `POST /vision/rtsp` to score a live camera stream. |
| **Web** | Public portal and admin | Brand site and signed-in admin dashboard. Separate from V5. |
| **V6** | Acoustic | Unusual-sound detection |
| **V7** | Correlation | One incident from camera, sensor, and microphone evidence |
| **V8** | Agents and alerts | Local model writes an actionable alert |
| **V9** | Similar incidents | pgvector search over incident summaries |
| **V10** | Monitoring | OpenTelemetry, Prometheus, and Grafana |
| **V11** | MQTT | Device messages enter the same event API |
| **V12** | Deployment | Docker images and AWS run notes |

## Branches

```text
master
develop
qa
prod
version/v1-core
version/v2-event-bus
version/v3-dashboard
version/v4-sensor
version/v5-vision
version/v5.1-yolo
version/v5.2-sensor-streaming
version/web-portal
version/v6-acoustic
version/v7-correlation
version/v8-agents
version/v9-similar-incidents
version/v10-monitoring
version/v11-mqtt
version/v12-deployment
```

Feature branches:

```text
feature/1-core-events
feature/2-event-bus
feature/3-dashboard
feature/4-sensor
feature/5-vision
feature/5.1-yolo
feature/5.2-sensor-streaming
feature/web-portal
feature/6-acoustic
feature/7-correlation
feature/8-agents
feature/9-similar-incidents
feature/10-monitoring
feature/11-mqtt
feature/12-deployment
```

## Tags

```text
v1.0.0  V1 — Core event store
v2.0.0  V2 — Event bus and rules
v3.0.0  V3 — Dashboard
v4.0.0  V4 — Sensor
v5.0.0  V5 — Vision
v5.1.0  V5.1 — YOLO vision
v5.2.0  V5.2 — Sensor and streaming
web-1.0.0 Web — Public portal and admin
v6.0.0  V6 — Acoustic
v7.0.0  V7 — Correlation
v8.0.0  V8 — Agents and alerts
v9.0.0  V9 — Similar incidents
v10.0.0 V10 — Monitoring
v11.0.0 V11 — MQTT
v12.0.0 V12 — Deployment
```

## Workflow for a version

```text
develop
  └── feature/1-core-events
        └── develop
              └── version/v1-core
                    └── tag v1.0.0
```

Start from `develop`:

```powershell
git checkout develop
git pull origin develop
git checkout -b feature/1-core-events
```

After tests pass, merge and tag:

```powershell
git checkout develop
git merge --no-ff feature/1-core-events -m "feat: store sites, devices, and events"
git checkout -b version/v1-core
git tag -a v1.0.0 -m "KRIYOMA V1 - Core event store"
```

Push only when you decide the version is ready. The next feature branch starts from the updated `develop`.
