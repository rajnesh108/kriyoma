import cv2
import numpy as np
import pytest

from app.vision import activity_for, detect_people, detect_people_yolo, detections_from_boxes, require_rtsp_url


def test_tall_box_is_a_standing_person():
    detections = detections_from_boxes([(10, 20, 64, 128, 0.82)], "2026-12-15T09:00:00.000Z")

    assert len(detections) == 1
    detection = detections[0]
    assert detection.label == "person"
    assert detection.activity == "standing"
    assert detection.confidence == 0.82
    assert detection.event("camera-1") == {
        "deviceId": "camera-1",
        "eventType": "camera.detection",
        "occurredAt": "2026-12-15T09:00:00.000Z",
        "payload": {
            "label": "person",
            "confidence": 0.82,
            "activity": "standing",
            "box": {"x": 10, "y": 20, "width": 64, "height": 128},
        },
    }


def test_wide_box_is_a_low_person():
    detections = detections_from_boxes([(0, 0, 120, 40, 2.5)])

    assert detections[0].activity == "low"
    assert detections[0].confidence == 1.0


def test_overlapping_boxes_collapse_to_the_stronger_one():
    detections = detections_from_boxes(
        [
            (10, 10, 64, 128, 0.4),
            (12, 14, 64, 128, 0.9),
            (400, 10, 64, 128, 0.5),
        ]
    )

    assert len(detections) == 2
    assert detections[0].confidence == 0.9
    assert detections[1].x == 400


def test_weak_box_is_dropped():
    assert detections_from_boxes([(0, 0, 64, 128, 0.05)]) == []


def test_activity_names():
    assert activity_for(64, 128) == "standing"
    assert activity_for(128, 64) == "low"


def test_blank_frame_has_no_people():
    image = np.full((240, 320, 3), 255, dtype=np.uint8)
    ok, encoded = cv2.imencode(".jpg", image)
    assert ok
    frame = encoded.tobytes()
    assert detect_people(frame) == []
    assert detect_people_yolo(frame) == []


def test_rtsp_url_must_be_a_stream():
    assert require_rtsp_url("rtsp://192.168.1.50/stream") == "rtsp://192.168.1.50/stream"
    assert require_rtsp_url("rtsps://camera.local/live") == "rtsps://camera.local/live"
    with pytest.raises(ValueError, match="rtsp://"):
        require_rtsp_url("http://192.168.1.50/stream")
    with pytest.raises(ValueError, match="rtsp://"):
        require_rtsp_url("C:/videos/lobby.mp4")


def test_unreadable_frame_raises():
    with pytest.raises(ValueError, match="could not be read"):
        detect_people(b"not-an-image")
