import os
import time
from datetime import datetime, timezone

import httpx
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field

from app.sensor import Anomaly, Reading, find_anomalies
from app.vision import (
    Detection,
    detect_people,
    detect_people_yolo,
    encode_frame,
    grab_rtsp_frame,
)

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


class RtspCapture(BaseModel):
    deviceId: str = Field(min_length=1)
    url: str = Field(min_length=8)
    detector: str = "hog"
    recordedAt: datetime | None = None
    samples: int = Field(default=1, ge=1, le=5)
    intervalSeconds: int = Field(default=2, ge=1, le=30)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/sensor/readings")
def sensor_readings(batch: ReadingBatch) -> dict[str, object]:
    readings = [_to_reading(item) for item in batch.readings]
    anomalies = find_anomalies(readings)
    if not anomalies:
        return {"anomalies": [], "events": []}
    events = _publish(batch.deviceId, anomalies)
    return {
        "anomalies": [_public_anomaly(item) for item in anomalies],
        "events": events,
    }


@app.post("/vision/frames")
async def vision_frames(
    deviceId: str = Form(min_length=1),
    frame: UploadFile = File(),
    recordedAt: str | None = Form(default=None),
    detector: str = Form(default="hog"),
) -> dict[str, object]:
    return await _vision_response(deviceId, frame, recordedAt, detector)


@app.post("/vision/frames/yolo")
async def vision_frames_yolo(
    deviceId: str = Form(min_length=1),
    frame: UploadFile = File(),
    recordedAt: str | None = Form(default=None),
) -> dict[str, object]:
    return await _vision_response(deviceId, frame, recordedAt, "yolo")


async def _vision_response(
    device_id: str,
    frame: UploadFile,
    recorded_at_raw: str | None,
    detector: str,
) -> dict[str, object]:
    contents = await frame.read()
    if len(contents) > 8_000_000:
        raise HTTPException(status_code=400, detail="Frame must be 8 MB or smaller")
    recorded_at = _recorded_at(recorded_at_raw)
    scan = _person_scan(detector)
    try:
        detections = scan(contents, recorded_at)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    if not detections:
        return {"detections": [], "events": []}
    return {
        "detections": [_public_detection(item) for item in detections],
        "events": _publish(device_id, detections),
    }


@app.post("/vision/rtsp")
def vision_rtsp(body: RtspCapture) -> dict[str, object]:
    scan = _person_scan(body.detector)
    recorded_at = _timestamp(body.recordedAt)
    detections: list[Detection] = []
    try:
        for index in range(body.samples):
            if index > 0:
                time.sleep(body.intervalSeconds)
            frame = encode_frame(grab_rtsp_frame(body.url))
            detections.extend(scan(frame, recorded_at))
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    if not detections:
        return {"detections": [], "events": [], "framesRead": body.samples}
    return {
        "detections": [_public_detection(item) for item in detections],
        "events": _publish(body.deviceId, detections),
        "framesRead": body.samples,
    }


def _person_scan(detector: str):
    name = detector.strip().lower()
    if name == "" or name == "hog":
        return detect_people
    if name == "yolo":
        return detect_people_yolo
    raise HTTPException(status_code=400, detail="detector must be hog or yolo")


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


def _recorded_at(value: str | None) -> str | None:
    if value is None or value.strip() == "":
        return None
    try:
        parsed = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
    except ValueError as error:
        raise HTTPException(status_code=400, detail="recordedAt must be an ISO timestamp") from error
    return _timestamp(parsed)


def _publish(device_id: str, items: list[Anomaly] | list[Detection]) -> list[dict]:
    events: list[dict] = []
    try:
        with httpx.Client(timeout=10) as client:
            for item in items:
                response = client.post(f"{core_api_url}/api/events", json=item.event(device_id))
                if response.status_code >= 500:
                    raise HTTPException(status_code=503, detail=f"Core API is unavailable. {response.text}")
                if response.status_code >= 400:
                    raise HTTPException(status_code=response.status_code, detail=response.text)
                events.append(response.json())
    except httpx.HTTPError as error:
        raise HTTPException(status_code=503, detail=f"Core API is unavailable. {error}") from error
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


def _public_detection(item: Detection) -> dict[str, object]:
    return {
        "label": item.label,
        "confidence": round(item.confidence, 3),
        "activity": item.activity,
        "recordedAt": item.recorded_at,
        "box": {
            "x": item.x,
            "y": item.y,
            "width": item.width,
            "height": item.height,
        },
    }
