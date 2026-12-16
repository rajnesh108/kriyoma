# Sensor-by-sensor protocol guide

Choose the protocol from the kind of reading and how often it moves. A temperature sample every minute and a camera stream do not share one transport.

| Sensor type | Typical data and speed | Best protocols | Why it fits |
| --- | --- | --- | --- |
| Environmental (temperature, humidity, air quality) | Tiny numbers, every few seconds to minutes | MQTT, CoAP, BLE, Zigbee | Low power and minimal packet overhead for infrequent, small updates |
| GPS / location trackers | Coordinates and speed, every 1–60 seconds | MQTT, raw TCP/UDP, LoRaWAN | Handles spotty cellular links well; binary TCP/UDP saves mobile data |
| Motion and security (PIR, door/window) | Event-driven (1 or 0 on trigger) | MQTT, Zigbee, Z-Wave, Thread | Instant push alerts when triggered, while sleeping to save battery otherwise |
| Cameras and thermal (CMOS, IR imaging) | Continuous video and image frames | RTSP, WebRTC, HTTP/MJPEG | Built to handle high-bandwidth, continuous multimedia streams |
| High-speed motion (IMU, accelerometer, vibration) | Fast bursts (50–1,000+ readings per second) | WebSockets, raw UDP, gRPC, SPI/I2C (wired) | Handles rapid, continuous streaming without per-message header bloat |
| LiDAR and radar (3D mapping, distance) | Dense point clouds at high frame rates | ROS 2 (DDS), raw UDP, gRPC | Designed for high-throughput, low-latency spatial and robotics data |
| Industrial meters (voltage, flow, pressure) | Continuous polling or telemetry | Modbus (TCP/RTU), OPC UA, MQTT | Industrial standards built for noise immunity, reliability, and PLC integration |
| Audio and acoustic (microphones, ultrasonic) | Continuous audio waveform | WebRTC, RTSP, I2S (wired) | Maintains smooth timing and low latency for sound streams |

## Two layers

Connecting a sensor to a Raspberry Pi or a server usually crosses two protocol layers.

1. **Board to sensor (wired).** Close-range chips talk directly to the microcontroller or Pi using I2C, SPI, UART (serial), or I2S.
2. **Device to server (network).** After the board reads the sensor, it sends that data over Wi-Fi, Ethernet, 4G, or LoRa using network protocols such as MQTT, HTTP, or RTSP.

The wired layer never leaves the board. The network layer is what KRIYOMA’s APIs see.

## Where KRIYOMA is today

| Sensor | Layer KRIYOMA uses now | Later |
| --- | --- | --- |
| Climate (temperature, humidity, motion) | HTTP batch to `POST /sensor/readings`, or a finished event to Core | MQTT in V11 for the finished event |
| Camera | HTTP snapshot to `POST /vision/frames`, or `POST /vision/rtsp` for a live `rtsp://` stream | The video stays on the camera. Core stores the detection |
| Microphone | Finished `acoustic.detection` event to Core | Acoustic scoring is a later version. The audio stream itself stays on WebRTC, RTSP, or I2S |

Core stores the finished event. It does not carry the video, the point cloud, or the raw waveform.

## MQTT

MQTT is a publish-and-subscribe protocol for small messages. A device wakes, publishes one reading to a broker topic, and can sleep again. Temperature, GPS, and a door contact fit that pattern. V11 is the planned KRIYOMA step. The message that arrives is still a finished event for `POST /api/events`. The video and the raw waveform stay off that bus.

## RTSP

RTSP is how a camera offers live video, at an address such as `rtsp://192.168.1.50/stream`. The connection stays open and frames keep arriving. `POST /vision/rtsp` opens that address, reads one or a few frames, and scores them with the same person detector as `POST /vision/frames`. Core stores the person detection, not the video.
