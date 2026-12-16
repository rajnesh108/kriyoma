import os
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np

MAX_SIDE = 960
OVERLAP = 0.4
MIN_CONFIDENCE = 0.2
YOLO_MIN_CONFIDENCE = 0.25
INPUT_SIZE = 640
PERSON_CLASS = 0
MODEL_PATH = Path(
    os.environ.get("YOLO_MODEL", Path(__file__).resolve().parents[1] / "models" / "yolov8n.onnx")
)

_network: cv2.dnn.Net | None = None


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
    image = _decode(image_bytes)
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


def require_rtsp_url(url: str) -> str:
    cleaned = url.strip()
    lowered = cleaned.lower()
    if not lowered.startswith("rtsp://") and not lowered.startswith("rtsps://"):
        raise ValueError("url must start with rtsp:// or rtsps://")
    return cleaned


def grab_rtsp_frame(url: str) -> np.ndarray:
    stream = require_rtsp_url(url)
    capture = cv2.VideoCapture()
    open_timeout = getattr(cv2, "CAP_PROP_OPEN_TIMEOUT_MSEC", None)
    read_timeout = getattr(cv2, "CAP_PROP_READ_TIMEOUT_MSEC", None)
    if open_timeout is not None:
        capture.set(open_timeout, 8000)
    if read_timeout is not None:
        capture.set(read_timeout, 8000)
    opened = capture.open(stream, cv2.CAP_FFMPEG)
    try:
        if not opened:
            raise ValueError("RTSP stream could not be opened")
        ok, frame = capture.read()
        if not ok or frame is None:
            raise ValueError("RTSP stream did not return a frame")
        return frame
    finally:
        capture.release()


def encode_frame(frame: np.ndarray) -> bytes:
    ok, encoded = cv2.imencode(".jpg", frame)
    if not ok:
        raise ValueError("Frame could not be encoded")
    return encoded.tobytes()


def detect_people_yolo(image_bytes: bytes, recorded_at: str | None = None) -> list[Detection]:
    image = _decode(image_bytes)
    canvas, scale, pad_x, pad_y = _letterbox(image)
    blob = cv2.dnn.blobFromImage(
        canvas,
        scalefactor=1 / 255.0,
        size=(INPUT_SIZE, INPUT_SIZE),
        swapRB=True,
        crop=False,
    )
    net = _load_net()
    net.setInput(blob)
    output = net.forward()
    height, width = image.shape[:2]
    return detections_from_boxes(_people_boxes(output, scale, pad_x, pad_y, width, height), recorded_at)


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


def _decode(image_bytes: bytes) -> np.ndarray:
    array = np.frombuffer(image_bytes, dtype=np.uint8)
    image = cv2.imdecode(array, cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError("Frame could not be read as an image")
    return image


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


def _load_net() -> cv2.dnn.Net:
    global _network
    if _network is None:
        if not MODEL_PATH.is_file():
            raise RuntimeError(f"YOLO model was not found at {MODEL_PATH}")
        _network = cv2.dnn.readNetFromONNX(str(MODEL_PATH))
        _network.setPreferableBackend(cv2.dnn.DNN_BACKEND_OPENCV)
        _network.setPreferableTarget(cv2.dnn.DNN_TARGET_CPU)
    return _network


def _letterbox(image: np.ndarray) -> tuple[np.ndarray, float, int, int]:
    height, width = image.shape[:2]
    scale = min(INPUT_SIZE / height, INPUT_SIZE / width)
    resized_w = max(1, int(round(width * scale)))
    resized_h = max(1, int(round(height * scale)))
    resized = cv2.resize(image, (resized_w, resized_h), interpolation=cv2.INTER_LINEAR)
    canvas = np.full((INPUT_SIZE, INPUT_SIZE, 3), 114, dtype=np.uint8)
    pad_x = (INPUT_SIZE - resized_w) // 2
    pad_y = (INPUT_SIZE - resized_h) // 2
    canvas[pad_y : pad_y + resized_h, pad_x : pad_x + resized_w] = resized
    return canvas, scale, pad_x, pad_y


def _people_boxes(
    output: np.ndarray,
    scale: float,
    pad_x: int,
    pad_y: int,
    image_width: int,
    image_height: int,
) -> list[tuple[int, int, int, int, float]]:
    prediction = np.squeeze(output)
    if prediction.ndim != 2:
        return []
    if prediction.shape[0] < prediction.shape[1]:
        prediction = prediction.T
    boxes: list[tuple[int, int, int, int, float]] = []
    for row in prediction:
        class_scores = row[4:]
        class_id = int(np.argmax(class_scores))
        confidence = float(class_scores[class_id])
        if class_id != PERSON_CLASS or confidence < YOLO_MIN_CONFIDENCE:
            continue
        center_x, center_y, box_w, box_h = (float(value) for value in row[:4])
        left = (center_x - box_w / 2 - pad_x) / scale
        top = (center_y - box_h / 2 - pad_y) / scale
        width = box_w / scale
        height = box_h / scale
        x = int(round(max(0, min(image_width - 1, left))))
        y = int(round(max(0, min(image_height - 1, top))))
        right = int(round(max(0, min(image_width, left + width))))
        bottom = int(round(max(0, min(image_height, top + height))))
        boxes.append((x, y, max(1, right - x), max(1, bottom - y), confidence))
    return boxes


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
