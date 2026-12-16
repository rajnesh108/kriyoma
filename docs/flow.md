# Application flow

KRIYOMA has three programs. Each one owns a different kind of API. Add a row to the tables below, and a note on the diagram, when a new version adds an API or a new reason to report an incident.

| Program | Address | Kind of work |
| --- | --- | --- |
| Core server | http://localhost:4100 | Places, devices, finished events, rules, and incidents |
| Intelligence server | http://localhost:8100 | Scoring raw sensor batches and camera frames |
| Frontend server | http://localhost:3000 | The public site and the admin view of what Core stored |

How to start them is in [configuration.md](configuration.md). Which physical device calls which API is in [devices.md](devices.md).

## The picture

A device, or Postman, either sends a finished event straight to Core, or sends raw data to the intelligence server. The intelligence server calls Core only when it finds something worth storing. Core always saves that event. It reports an incident only when a rule matches.

```mermaid
flowchart TD
  caller[Device or Postman]
  catalog[Core catalog API]
  events[Core event API]
  sensor[Intelligence sensor API]
  vision[Intelligence vision API]
  redis[Redis stream kriyoma:events]
  rules[Enabled rules]
  incident[Open incident for the zone]
  stored[Event stored only]

  caller -->|sites, zones, devices| catalog
  caller -->|finished event| events
  caller -->|raw readings| sensor
  caller -->|camera frame| vision
  catalog --> events
  sensor -->|anomaly only| events
  vision -->|person only| events
  events --> redis --> rules
  rules -->|rule matches| incident
  rules -->|no rule matches| stored
```

## API types

### Core catalog API

This API builds the map the other calls depend on. An event needs a device. A device belongs to a zone. A zone belongs to a site.

| Call | What it does |
| --- | --- |
| `POST /api/sites` and `GET /api/sites` | Create and list sites |
| `POST /api/sites/{siteId}/zones` and `GET /api/sites/{siteId}/zones` | Create and list zones |
| `POST /api/zones/{zoneId}/devices` and `GET /api/zones/{zoneId}/devices` | Create and list devices |
| `GET /api/devices/{id}` | Read one device |
| `GET /api/health` | Core, Postgres, and Redis are up |

Device kind is `camera`, `sensor`, or `microphone`.

### Core event API

This API saves one finished event. The caller already knows the type and the payload. Core does not decide whether a temperature is odd or whether a picture contains a person.

| Call | What it does |
| --- | --- |
| `POST /api/events` | Check the device, insert the event, publish its id |
| `GET /api/events` | List events, filtered by site, zone, or device |

After the insert, Core publishes only the event id to the Redis stream `kriyoma:events`. A loop in the same Core process reads that id, runs the rules, and then removes the id from Redis. Postgres keeps the event.

### Core rules and incidents API

Incidents are not created by a POST from the device. The Core loop creates them after a saved event matches a rule.

| Call | What it does |
| --- | --- |
| `GET /api/rules` and `POST /api/rules` | List rules and add one |
| `GET /api/incidents` | List incidents for a site, zone, or status |
| `GET /api/incidents/{id}` | One incident and the events attached to it |

### Intelligence sensor API

This API scores a batch. Quiet readings stay out of Core. An odd reading is posted to Core as `sensor.anomaly`.

| Call | What it does |
| --- | --- |
| `GET /health` | The intelligence process is up |
| `POST /sensor/readings` | Score `temperatureC`, `humidityPct`, and `motion` for one device |

A batch of about 22°C with one 45°C reading posts the 45°C spike. A steady batch posts nothing.

### Intelligence vision API

This API scores one camera frame. A frame with no person stays out of Core. A person is posted to Core as `camera.detection`.

| Call | What it does |
| --- | --- |
| `POST /vision/frames` | HOG person scan. Send `detector=yolo` to use YOLOv8n instead |
| `POST /vision/frames/yolo` | The same frame call, always YOLOv8n |
| `POST /vision/rtsp` | Open an `rtsp://` camera, read 1 to 5 frames, and score each one the same way |

HOG looks for a full upright body. YOLO is the optional scan for closer, partial, and CCTV views. Both keep the person class and post the same event shape: label, confidence, activity (`standing` or `low`), and a box.

## When an incident is reported

Saving an event and reporting an incident are two steps.

1. The event is stored as soon as `POST /api/events` succeeds.
2. The Core loop loads the enabled rules. If none match, the event stays stored and no incident is opened.
3. If a rule matches, the loop looks for an open incident in the same zone whose time is within `CORRELATION_WINDOW_SECONDS` of this event. The default window is 30 seconds.
4. An open incident in that window gets this event attached. Otherwise a new open incident is created for the zone.

These are the rules installed with the schema:

| Rule | Event type | Match | Who usually sends it |
| --- | --- | --- | --- |
| High temperature | `sensor.reading` | `temperatureC` greater than 30 | A caller that already has a finished reading |
| Motion detected | `sensor.motion` | `motion` equal to true | A caller that already knows motion happened |
| Sensor anomaly | `sensor.anomaly` | `anomaly` equal to true | The intelligence sensor API, after it scores a batch |
| Person detected | `camera.detection` | `label` equal to `person` | The intelligence vision API, after it scores a frame |

These calls do not report an incident:

| What happened | Why there is no incident |
| --- | --- |
| A sensor batch stays near normal, with no motion | The intelligence server does not call Core |
| A frame contains no person | The intelligence server does not call Core |
| `acoustic.detection` is posted to Core | The event is stored. No acoustic rule is installed yet |
| An event is stored and no enabled rule matches its type and payload | The event remains in Postgres only |

Two matching events in the same zone inside the 30 second window become one incident. A later match outside that window opens another incident.

## Versions in this flow

When a version adds an API or a new incident reason, add one row here and adjust the diagram.

| Version | Added to the flow |
| --- | --- |
| V1 | Catalog API and event API. Sites, zones, devices, and stored events |
| V2 | Redis stream, rules, and incidents. A match opens or joins a zone incident |
| V3 | Admin dashboard reads the same sites, devices, events, and incidents |
| V4 | Sensor API. A batch can become one `sensor.anomaly` event |
| V5 | Vision API with HOG. A frame can become one `camera.detection` event |
| V5.1 | Optional YOLO scan on the vision API. The default frame call stays HOG |
| V5.2 | Sensor and streaming. This flow, the incident rules, MQTT, and RTSP, recorded in [v5.2.md](v5.2.md) |
| Web | Public pages and admin sign-in. They do not score devices or open incidents |
| V6 | Acoustic scoring is planned. Until then a microphone event is stored and does not open an incident by itself |
| V11 | MQTT is planned. A finished event can arrive through a broker and still land on `POST /api/events`. Video stays on RTSP |

`POST /vision/rtsp` reads frames from an address such as `rtsp://192.168.1.50/stream` and scores them on the vision API. MQTT, planned for V11, can carry the finished event after that scan. The detail is in [v5.2.md](v5.2.md).
