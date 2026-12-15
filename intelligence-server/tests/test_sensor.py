from app.sensor import Reading, find_anomalies


def test_temperature_spike_is_a_zscore_anomaly():
    readings = [Reading(temperature_c=22) for _ in range(12)]
    readings.append(Reading(temperature_c=45, recorded_at="2026-12-15T08:00:00.000Z"))

    anomalies = [item for item in find_anomalies(readings) if item.field == "temperatureC"]

    assert len(anomalies) == 1
    assert anomalies[0].value == 45
    assert anomalies[0].method == "zscore"
    assert anomalies[0].score is not None and anomalies[0].score > 2
    assert anomalies[0].recorded_at == "2026-12-15T08:00:00.000Z"


def test_flat_room_temperature_is_not_an_anomaly():
    readings = [Reading(temperature_c=22, humidity_pct=45, motion=False) for _ in range(8)]

    assert find_anomalies(readings) == []


def test_one_hot_reading_uses_the_temperature_threshold():
    anomalies = find_anomalies([Reading(temperature_c=35)])

    assert len(anomalies) == 1
    assert anomalies[0].field == "temperatureC"
    assert anomalies[0].method == "threshold"
    assert anomalies[0].score is None


def test_motion_spike_in_a_quiet_series_is_an_anomaly():
    readings = [Reading(motion=False) for _ in range(12)]
    readings.append(Reading(motion=True))

    anomalies = find_anomalies(readings)

    assert len(anomalies) == 1
    assert anomalies[0].field == "motion"
    assert anomalies[0].value is True
    assert anomalies[0].method == "zscore"


def test_event_body_matches_the_core_api():
    anomaly = find_anomalies([Reading(temperature_c=35, recorded_at="2026-12-15T08:00:00.000Z")])[0]

    assert anomaly.event("device-1") == {
        "deviceId": "device-1",
        "eventType": "sensor.anomaly",
        "occurredAt": "2026-12-15T08:00:00.000Z",
        "payload": {
            "anomaly": True,
            "field": "temperatureC",
            "value": 35,
            "method": "threshold",
        },
    }
