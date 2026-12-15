import os
from datetime import datetime, timezone

import httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from app.sensor import Anomaly, Reading, find_anomalies

app = FastAPI(title="KRIYOMA intelligence")
core_api_url = os.environ.get("CORE_API_URL", "http://127.0.0.1:4100").rstrip("/")


class ReadingInput(BaseModel):
    temperatureC: float | None = None
    humidityPct: float | None = None
    motion: bool | None = None
    recordedAt: datetime | None = None


class ReadingBatch(BaseModel):
    deviceId: str = Field(min_length=1)
    readings: list[ReadingInput] = Field(min_length=1, max_length=500)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/sensor/readings")
def sensor_readings(batch: ReadingBatch) -> dict[str, object]:
    readings = [_to_reading(item) for item in batch.readings]
    anomalies = find_anomalies(readings)
    if not anomalies:
        return {"anomalies": [], "events": []}
    try:
        events = _publish(batch.deviceId, anomalies)
    except httpx.HTTPError as error:
        raise HTTPException(status_code=503, detail=f"Core API is unavailable. {error}") from error
    return {
        "anomalies": [_public_anomaly(item) for item in anomalies],
        "events": events,
    }


def _to_reading(item: ReadingInput) -> Reading:
    return Reading(
        temperature_c=item.temperatureC,
        humidity_pct=item.humidityPct,
        motion=item.motion,
        recorded_at=_timestamp(item.recordedAt),
    )


def _timestamp(value: datetime | None) -> str | None:
    if value is None:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"


def _publish(device_id: str, anomalies: list[Anomaly]) -> list[dict]:
    events: list[dict] = []
    with httpx.Client(timeout=10) as client:
        for anomaly in anomalies:
            response = client.post(f"{core_api_url}/api/events", json=anomaly.event(device_id))
            response.raise_for_status()
            events.append(response.json())
    return events


def _public_anomaly(item: Anomaly) -> dict[str, object]:
    body: dict[str, object] = {
        "field": item.field,
        "value": item.value,
        "method": item.method,
        "recordedAt": item.recorded_at,
    }
    if item.score is not None:
        body["score"] = round(item.score, 3)
    if item.baseline is not None:
        body["baseline"] = round(item.baseline, 3)
    return body
