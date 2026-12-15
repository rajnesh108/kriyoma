# Which API each device calls

A physical device is not connected to either API yet. Postman, the seed, and the sensor service are the callers. When a device is connected, the choice depends on what the message already is.

| API | Address | Call it when |
| --- | --- | --- |
| Sensor service | `POST http://localhost:8100/sensor/readings` | The device sends a batch of raw measurements and KRIYOMA should decide which ones are odd |
| Vision service | `POST http://localhost:8100/vision/frames` | The camera sends a frame and KRIYOMA should name the people and their activity |
| Core API | `POST http://localhost:4100/api/events` | The message is already one finished event to store |

Core then stores that event and, if a rule matches, opens or joins an incident. The three seeded devices at North Gate, zone Entrance, use the calls below.

| Device | Id | Kind | API it calls |
| --- | --- | --- | --- |
| Entrance Camera | `eed1796b-2510-4b07-86f2-2a7daf348c49` | camera | Vision service, or Core when the camera already has a finished detection |
| Entrance Climate | `c85b5f53-efec-4855-ab38-1e06aefeffab` | sensor | Sensor service, or Core when every reading should be saved |
| Entrance Microphone | `b98088ae-5061-49bc-8437-d765f57920cd` | microphone | Core |

## Entrance Camera

This camera can send a frame, or it can send a detection it already computed. There are two ways.

**One frame.** Call the vision service when KRIYOMA should find the people:

`POST http://localhost:8100/vision/frames`

The form has `deviceId`, a file field `frame`, and an optional `recordedAt`. A standing person comes back as one detection. The vision service calls Core for that person as `camera.detection`, with `label` `person`, a confidence, an activity (`standing` or `low`), and the box. The camera does not make that second call. A frame with no person sends nothing to Core.

**One finished detection.** Call Core when the camera already knows what it saw:

`POST http://localhost:4100/api/events`

```json
{
  "deviceId": "eed1796b-2510-4b07-86f2-2a7daf348c49",
  "eventType": "camera.detection",
  "payload": { "label": "person", "confidence": 0.93, "activity": "standing" }
}
```

The Core rule `Person detected` matches `label` equal to `person`, so either path opens or joins an incident for Entrance.

## Entrance Climate

This sensor sends many temperatures, humidities, and motion flags. There are two ways to send them.

**Batch of raw readings.** Call the sensor service when KRIYOMA should decide which readings are odd:

`POST http://localhost:8100/sensor/readings`

The body is the device id plus the list of readings (`temperatureC`, `humidityPct`, `motion`, and an optional `recordedAt`). Twelve readings near 22°C and one at 45°C produce one anomaly. The sensor service keeps the quiet readings and calls Core only for the odd one, as `sensor.anomaly`. The device does not make that second call. A steady batch, such as 22°C with no motion, sends nothing to Core.

**One finished reading.** Call Core when you want that reading saved, including a normal one:

`POST http://localhost:4100/api/events`

| What the sensor already knows | Event type | Example payload |
| --- | --- | --- |
| A temperature and humidity to store | `sensor.reading` | `{ "temperatureC": 31.4, "humidityPct": 62 }` |
| Motion happened | `sensor.motion` | `{ "motion": true }` |

A `sensor.reading` of 31.4°C matches the high-temperature rule on its own. A `sensor.motion` with `motion: true` matches the motion rule. Neither needs the sensor service.

## Entrance Microphone

The microphone already knows what it heard. It calls Core with one event:

`POST http://localhost:4100/api/events`

```json
{
  "deviceId": "b98088ae-5061-49bc-8437-d765f57920cd",
  "eventType": "acoustic.detection",
  "payload": { "label": "impact", "levelDb": 78 }
}
```

The microphone does not call the sensor service. Sound scoring arrives in a later version. Until then, this event is stored. It does not match a sensor rule, so it does not open an incident by itself.

## Who calls Core after the sensor service

The sensor service is also a caller of Core. After it finds the 45°C spike on Entrance Climate, it posts this to `POST /api/events`:

```json
{
  "deviceId": "c85b5f53-efec-4855-ab38-1e06aefeffab",
  "eventType": "sensor.anomaly",
  "payload": {
    "anomaly": true,
    "field": "temperatureC",
    "value": 45,
    "method": "zscore"
  }
}
```

The Core rule `Sensor anomaly` matches `anomaly` equal to true, so that event opens or joins an incident for Entrance.

The vision service is also a caller of Core. After it finds a person on Entrance Camera, it posts `camera.detection` with `label` `person` to `POST /api/events`. The `Person detected` rule matches that label.

Later, V11 brings device messages in over MQTT, and those messages still land on the Core event API. The sensor API stays the step that scores a batch before anything odd is stored. The vision API stays the step that scores a frame before a person is stored.
