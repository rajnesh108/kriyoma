# KRIYOMA

Systems that perceive, understand, reason, and act.

Each version is tested and tagged before the next one starts. V4 is the version in this tree. How versions move is in [docs/github-flow.md](docs/github-flow.md). How to run V1 is in [docs/v1.md](docs/v1.md). V2 incidents are in [docs/v2.md](docs/v2.md). The dashboard is in [docs/v3.md](docs/v3.md). Sensor anomalies are in [docs/v4.md](docs/v4.md). Which API each device calls is in [docs/devices.md](docs/devices.md). API curls are in [docs/v1-api.md](docs/v1-api.md), [docs/v2-api.md](docs/v2-api.md), and [docs/v4-api.md](docs/v4-api.md). Database connection details are in [docs/configuration.md](docs/configuration.md).

| Version | What you build | What you demonstrate |
| --- | --- | --- |
| **V1** | Core event store | Sites, zones, devices, and events in PostgreSQL |
| **V2** | Event bus and rules | Redis Streams and zone incidents |
| **V3** | Dashboard | Next.js view of devices, events, and incidents |
| **V4** | Sensor | Temperature, humidity, and motion anomalies |
| **V5** | Vision | Object and activity detection |
| **V6** | Acoustic | Unusual-sound detection |
| **V7** | Correlation | One incident from camera, sensor, and microphone evidence |
| **V8** | Agents and alerts | Local model writes an actionable alert |
| **V9** | Similar incidents | pgvector search over incident summaries |
| **V10** | Monitoring | OpenTelemetry, Prometheus, and Grafana |
| **V11** | MQTT | Device messages enter the same event API |
| **V12** | Deployment | Docker images and AWS run notes |

```powershell
docker compose up -d
npm install
npm test
npm run dev:api
npm run dev:web
npm run seed
```

The dashboard listens on http://localhost:3000. The API listens on http://localhost:4100. PostgreSQL listens on port 5433.
