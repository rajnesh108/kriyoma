from dataclasses import dataclass

import cv2
import numpy as np

MAX_SIDE = 960
OVERLAP = 0.4
MIN_CONFIDENCE = 0.2


@dataclass(frozen=True)
class Detection:
    label: str
    confidence: float
    activity: str
    x: int
    y: int
    width: int
    height: int
    recorded_at: str | None = None

    def event(self, device_id: str) -> dict:
        body: dict[str, object] = {
            "deviceId": device_id,
            "eventType": "camera.detection",
            "payload": {
                "label": self.label,
                "confidence": round(self.confidence, 3),
                "activity": self.activity,
                "box": {
                    "x": self.x,
                    "y": self.y,
                    "width": self.width,
                    "height": self.height,
                },
            },
        }
        if self.recorded_at:
            body["occurredAt"] = self.recorded_at
        return body


def detect_people(image_bytes: bytes, recorded_at: str | None = None) -> list[Detection]:
    array = np.frombuffer(image_bytes, dtype=np.uint8)
    image = cv2.imdecode(array, cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError("Frame could not be read as an image")
    resized, scale = _fit(image)
    hog = cv2.HOGDescriptor()
    hog.setSVMDetector(cv2.HOGDescriptor_getDefaultPeopleDetector())
    boxes, weights = hog.detectMultiScale(resized, winStride=(8, 8), padding=(8, 8), scale=1.05)
    found: list[tuple[int, int, int, int, float]] = []
    for box, weight in zip(boxes, weights):
        x, y, width, height = (int(part) for part in box)
        score = float(weight.reshape(-1)[0])
        found.append(
            (
                round(x / scale),
                round(y / scale),
                max(1, round(width / scale)),
                max(1, round(height / scale)),
                score,
            )
        )
    return detections_from_boxes(found, recorded_at)


def detections_from_boxes(
    boxes: list[tuple[int, int, int, int, float]],
    recorded_at: str | None = None,
) -> list[Detection]:
    ordered = sorted(boxes, key=lambda item: item[4], reverse=True)
    kept: list[Detection] = []
    for x, y, width, height, weight in ordered:
        if _confidence(weight) < MIN_CONFIDENCE:
            continue
        detection = Detection(
            label="person",
            confidence=_confidence(weight),
            activity=activity_for(width, height),
            x=x,
            y=y,
            width=width,
            height=height,
            recorded_at=recorded_at,
        )
        if any(_iou(detection, earlier) > OVERLAP for earlier in kept):
            continue
        kept.append(detection)
    return kept


def activity_for(width: int, height: int) -> str:
    if width <= 0 or height <= 0:
        return "low"
    if height >= width:
        return "standing"
    return "low"


def _confidence(weight: float) -> float:
    if weight <= 0:
        return 0.0
    if weight >= 1:
        return 1.0
    return weight


def _fit(image: np.ndarray) -> tuple[np.ndarray, float]:
    height, width = image.shape[:2]
    longest = max(height, width)
    scale = MAX_SIDE / longest if longest > MAX_SIDE else 1.0
    if scale == 1.0:
        return image, 1.0
    resized = cv2.resize(
        image,
        (max(1, round(width * scale)), max(1, round(height * scale))),
        interpolation=cv2.INTER_AREA,
    )
    return resized, scale


def _iou(left: Detection, right: Detection) -> float:
    ix1 = max(left.x, right.x)
    iy1 = max(left.y, right.y)
    ix2 = min(left.x + left.width, right.x + right.width)
    iy2 = min(left.y + left.height, right.y + right.height)
    intersection = max(0, ix2 - ix1) * max(0, iy2 - iy1)
    union = left.width * left.height + right.width * right.height - intersection
    if union <= 0:
        return 0.0
    return intersection / union
