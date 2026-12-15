from dataclasses import dataclass
from statistics import fmean

import numpy as np
from scipy import stats

Z_THRESHOLD = 2.0
MIN_SERIES = 3
TEMPERATURE_LIMIT_C = 30
HUMIDITY_LOW = 25
HUMIDITY_HIGH = 75


@dataclass(frozen=True)
class Reading:
    temperature_c: float | None = None
    humidity_pct: float | None = None
    motion: bool | None = None
    recorded_at: str | None = None


@dataclass(frozen=True)
class Anomaly:
    field: str
    value: float | bool
    score: float | None
    method: str
    baseline: float | None
    recorded_at: str | None

    def event(self, device_id: str) -> dict:
        payload: dict[str, float | bool | str] = {
            "anomaly": True,
            "field": self.field,
            "value": self.value if isinstance(self.value, bool) else round(float(self.value), 3),
            "method": self.method,
        }
        if self.score is not None:
            payload["score"] = round(self.score, 3)
        if self.baseline is not None:
            payload["baseline"] = round(self.baseline, 3)
        body: dict[str, object] = {
            "deviceId": device_id,
            "eventType": "sensor.anomaly",
            "payload": payload,
        }
        if self.recorded_at:
            body["occurredAt"] = self.recorded_at
        return body


def find_anomalies(readings: list[Reading], z_threshold: float = Z_THRESHOLD) -> list[Anomaly]:
    anomalies: list[Anomaly] = []
    anomalies.extend(_numeric_anomalies(readings, "temperatureC", [item.temperature_c for item in readings], z_threshold, _temperature_threshold))
    anomalies.extend(_numeric_anomalies(readings, "humidityPct", [item.humidity_pct for item in readings], z_threshold, _humidity_threshold))
    anomalies.extend(_numeric_anomalies(readings, "motion", _motion_values(readings), z_threshold, lambda value: value == 1))
    return anomalies


def _numeric_anomalies(readings, field, values, z_threshold, threshold) -> list[Anomaly]:
    present = [(index, float(value)) for index, value in enumerate(values) if value is not None]
    if not present:
        return []
    series = [value for _, value in present]
    baseline = fmean(series)
    scores = _zscores(series)
    use_zscore = scores is not None
    found: list[Anomaly] = []
    for (index, value), score in zip(present, scores or [None] * len(present)):
        if use_zscore and score is not None and abs(score) >= z_threshold:
            found.append(_anomaly(readings[index], field, value, score, "zscore", baseline))
        elif not use_zscore and threshold(value):
            found.append(_anomaly(readings[index], field, value, None, "threshold", None))
    return found


def _zscores(values: list[float]) -> list[float] | None:
    if len(values) < MIN_SERIES or float(np.std(values)) == 0:
        return None
    scores = stats.zscore(np.array(values, dtype=float), ddof=0)
    return [float(score) for score in scores]


def _temperature_threshold(value: float) -> bool:
    return value > TEMPERATURE_LIMIT_C


def _humidity_threshold(value: float) -> bool:
    return value < HUMIDITY_LOW or value > HUMIDITY_HIGH


def _motion_values(readings: list[Reading]) -> list[float | None]:
    return [None if item.motion is None else float(item.motion) for item in readings]


def _anomaly(reading: Reading, field: str, value: float, score: float | None, method: str, baseline: float | None) -> Anomaly:
    stored: float | bool = bool(value) if field == "motion" else value
    return Anomaly(
        field=field,
        value=stored,
        score=score,
        method=method,
        baseline=baseline,
        recorded_at=reading.recorded_at,
    )
